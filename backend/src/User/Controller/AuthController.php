<?php

namespace App\User\Controller;

use App\User\Dto\Request\RegisterRequest;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/auth')]
class AuthController
{
    #[Route('/login')]
    public function login() {}

    #[Route('/logout')]
    public function logout() {}

    #[Route('/register')]
    public function register(
        #[MapRequestPayload] RegisterRequest $request,
    ): JsonResponse {
        return new JsonResponse(['status' => 'ok'], JsonResponse::HTTP_OK);
    }
}
