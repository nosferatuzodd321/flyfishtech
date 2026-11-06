<?php
namespace App\Http\Controllers;
use App\Models\Message;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
class SupportController extends Controller
{
    public function index(Request $request)
    {
        $user=$request->user();
        if(!$user->messages()->exists()) Message::create(['user_id'=>$user->id,'sender'=>'admin','body'=>'Hi, how can we help you?']);
        $messages=$user->messages()->oldest()->get();
        $user->forceFill(['last_support_seen_at'=>now()])->save();
        return view('home.support',compact('messages'));
    }
    public function store(Request $request)
    {
        $data=$request->validate(['body'=>'nullable|string|max:2000','attachment'=>'nullable|file|image|mimes:jpg,jpeg,png,webp,gif|max:3072']);
        $path=null;
        if($request->hasFile('attachment')){
            $file=$request->file('attachment');
            $path=$file->storeAs('attachments',Str::uuid().'.'.$file->extension(),config('filesystems.default'));
        }
        $body=trim($data['body']??'');
        if($body===''&&!$path)return back()->withErrors(['body'=>'Message cannot be empty.']);
        Message::create(['user_id'=>$request->user()->id,'sender'=>'user','body'=>$body,'attachment_path'=>$path]);
        return redirect()->route('support');
    }
    public function attachment(Request $request,string $filename)
    {
        abort_unless(preg_match('/^[a-f0-9-]+\.(jpg|jpeg|png|webp|gif)$/i',$filename),404);
        $path='attachments/'.$filename;
        $message=Message::where('attachment_path',$path)->firstOrFail();
        abort_unless($request->user()->is_admin||$message->user_id===$request->user()->id,404);
        $disk=Storage::disk(config('filesystems.default'));
        abort_unless($disk->exists($path),404);
        return $disk->response($path);
    }
}
