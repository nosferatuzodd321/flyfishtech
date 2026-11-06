<?php
namespace App\Http\Controllers;
use App\Models\BlockedIp;
use App\Models\InvitationCode;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
class AuthController extends Controller
{
    public function loginForm(){return auth()->check()?redirect()->route(auth()->user()->is_admin?'admin':'home'):view('auth.login');}
    public function registerForm(){return auth()->check()?redirect()->route(auth()->user()->is_admin?'admin':'home'):view('auth.register');}
    public function login(Request $request)
    {
        $request->validate(['email'=>'required|email','password'=>'required|string|max:200']);
        $key='login:'.$request->ip();
        if(RateLimiter::tooManyAttempts($key,8))throw ValidationException::withMessages(['email'=>'Too many login attempts. Try again shortly.']);
        if(BlockedIp::whereKey($request->ip())->exists())throw ValidationException::withMessages(['email'=>'Access from this network is restricted.']);
        if(!Auth::attempt(['email'=>strtolower(trim($request->email)),'password'=>$request->password],$request->boolean('remember'))){
            RateLimiter::hit($key,300);throw ValidationException::withMessages(['email'=>'Invalid credentials.']);
        }
        $request->session()->regenerate();RateLimiter::clear($key);$user=$request->user();
        if($user->is_blocked){Auth::logout();$request->session()->invalidate();$request->session()->regenerateToken();throw ValidationException::withMessages(['email'=>'This account is suspended. Contact support.']);}
        $user->forceFill(['last_ip'=>$request->ip()])->save();
        return redirect()->intended(route($user->is_admin?'admin':'home'));
    }
    public function register(Request $request)
    {
        $key='register:'.$request->ip();
        if(RateLimiter::tooManyAttempts($key,5))throw ValidationException::withMessages(['email'=>'Too many registrations from this network.']);
        if(BlockedIp::whereKey($request->ip())->exists())abort(403,'Registration is unavailable from this network.');
        $data=$request->validate(['name'=>'required|string|max:80','email'=>'required|email|max:255|unique:users,email','password'=>'required|string|min:6|max:200|confirmed','withdraw_password'=>'required|string|min:4|max:200','invitation_code'=>'required|string|max:32']);
        if($data['password']===$data['withdraw_password'])throw ValidationException::withMessages(['withdraw_password'=>'Withdrawal password must differ from login password.']);
        $code=strtoupper(trim($data['invitation_code']));
        $user=DB::transaction(function()use($data,$code,$request){
            $invite=InvitationCode::whereKey($code)->lockForUpdate()->first();
            if(!$invite)throw ValidationException::withMessages(['invitation_code'=>'Invalid invitation code.']);
            return User::create(['name'=>trim($data['name']),'email'=>strtolower(trim($data['email'])),'password'=>$data['password'],'withdraw_password'=>$data['withdraw_password'],'invitation_code'=>$code,'last_ip'=>$request->ip()]);
        });
        Auth::login($user);$request->session()->regenerate();RateLimiter::clear($key);
        return redirect()->route('home');
    }
    public function logout(Request $request){Auth::logout();$request->session()->invalidate();$request->session()->regenerateToken();return redirect()->route('landing');}
}
