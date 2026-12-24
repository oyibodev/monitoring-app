<?php

namespace App\User\Dto\Response;

use App\User\Entity\User;

final class UserResponse
{
    public function __construct(public int $id, public string $email) {}

    public static function fromEntity(User $user): self
    {
        return new self(
            $user->getId(),
            (string) $user->getId() ? (string) $user->getEmail() : '', // simplify: (string) $user->getEmail() when id exists
        );
    }
}
