<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\NameGuard;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class SessionController extends Controller
{
    public function register(Request $request)
    {
        $request->merge(['email' => strtolower((string) $request->input('email'))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:40'],
            'email' => ['required', 'email', 'max:254', 'unique:users,email'],
            'password' => ['required', 'string', 'min:10', 'max:72', 'confirmed'],
        ], [
            'name.*' => 'Oyuncu adı 2–40 karakter olmalı.',
            'email.unique' => 'Bu e-posta adresi zaten kayıtlı.',
            'email.*' => 'Geçerli bir e-posta adresi gir.',
            'password.confirmed' => 'Parolalar eşleşmiyor.',
            'password.*' => 'Parola 10–72 karakter olmalı.',
        ]);
        $data['name'] = NameGuard::validateAndFormat($data['name']);
        unset($data['password_confirmation']);
        $user = User::create($data);
        Auth::login($user);
        $request->session()->regenerate();
        return response()->json($user->refresh()->only('name', 'email', 'is_admin'), 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate(['email' => 'required|email', 'password' => 'required|string']);
        $data['email'] = strtolower($data['email']);
        if (! Auth::attempt($data)) {
            throw ValidationException::withMessages(['email' => 'E-posta adresi veya parola hatalı.']);
        }
        $request->session()->regenerate();
        return $this->show($request);
    }

    public function show(Request $request)
    {
        return response()->json($request->user()?->only('name', 'email', 'is_admin'));
    }

    public function logout(Request $request)
    {
        if($device=$request->session()->get('push_device')){
            \Illuminate\Support\Facades\DB::table('push_devices')->where(['fingerprint'=>$device,'user_id'=>$request->user()->id])->delete();
        }
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        return response()->noContent();
    }
}

