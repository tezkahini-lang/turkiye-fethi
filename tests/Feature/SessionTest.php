<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SessionTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_cannot_grant_admin_access(): void
    {
        $data = ['name'=>'Deniz', 'email'=>'deniz@example.test', 'password'=>'sample-12345',
            'password_confirmation'=>'sample-12345', 'is_admin'=>true];
        $this->postJson('/api/register', $data)->assertCreated()
            ->assertJsonPath('is_admin', false)->assertJsonMissingPath('password');
        $this->getJson('/api/me')->assertOk()->assertJsonPath('name','Deniz Hanlığı');
        $this->getJson('/api/admin/summary')->assertForbidden();
        $this->postJson('/api/logout')->assertNoContent();
        $this->assertGuest();
        $this->postJson('/api/register', $data)->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_login_and_access_control(): void
    {
        $user = User::factory()->create();
        $this->getJson('/api/me')->assertUnauthorized();
        $this->getJson('/api/admin/summary')->assertUnauthorized();
        $this->postJson('/api/login', ['email'=>$user->email,'password'=>'invalid'])->assertUnprocessable();
        $this->postJson('/api/login', ['email'=>$user->email,'password'=>'password'])->assertOk();
        $this->assertAuthenticatedAs($user);
    }

    public function test_admin_promotion_and_revocation(): void
    {
        $user = User::factory()->create();
        $this->artisan('player:admin', ['email'=>$user->email])->assertSuccessful();
        $this->actingAs($user->refresh())->getJson('/api/admin/summary')->assertExactJson(['players'=>1]);
        $this->artisan('player:admin', ['email'=>$user->email,'--revoke'=>true])->assertSuccessful();
        $this->actingAs($user->refresh())->getJson('/api/admin/summary')->assertForbidden();
    }

    public function test_password_confirmation(): void
    {
        $this->postJson('/api/register', ['name'=>'Deniz','email'=>'test@example.test','password'=>'sample-12345'])
            ->assertUnprocessable()->assertJsonValidationErrors('password');
        $this->assertDatabaseCount('users',0);
    }

    public function test_name_guard_blocks_invalid_and_appends_hanligi(): void
    {
        foreach (['xman', 'Erhan123', 'fuckyou', 'Kürt', 'Çerkez', 'amk'] as $bad) {
            try {
                \App\Services\NameGuard::validateAndFormat($bad);
                $this->fail("Expected NameGuard to reject: $bad");
            } catch (\Illuminate\Validation\ValidationException $e) {
                $this->assertArrayHasKey('name', $e->errors());
            }
        }
        $base = ['email' => 'test2@example.test', 'password' => 'sample-12345', 'password_confirmation' => 'sample-12345'];
        $this->postJson('/api/register', $base + ['name' => 'Erhan123'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('name');
        $this->postJson('/api/register', $base + ['name' => 'alparslan'])
            ->assertCreated()
            ->assertJsonPath('name', 'Alparslan Hanlığı');
    }
}
