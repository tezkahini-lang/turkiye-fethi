<?php
$_SERVER['HTTPS']='on';
$_SERVER['SERVER_PORT']=8443;
$_SERVER['REMOTE_ADDR']=$_SERVER['HTTP_X_AKIN_ADDR']??'127.0.0.1';
return require dirname(__DIR__).'/vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php';
