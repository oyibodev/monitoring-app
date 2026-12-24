<?php

namespace App\User\Controller;

use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/auth')]
class AuthController
{
    #[Route('/login')]
    public function login() {}

    #[Route('/logout')]
    public function logout() {}

    #[Route('/register')]
    public function register() {}
}
