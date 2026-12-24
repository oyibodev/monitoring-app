<?php

namespace App\Controller;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api')]
class ApiController
{
    #[Route('/health', name: 'app_health')]
    public function health(): JsonResponse
    {
        return new JsonResponse(['status' => 'ok'], JsonResponse::HTTP_OK);
    }
}
