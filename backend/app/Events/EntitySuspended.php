<?php

namespace App\Events;

use App\Models\Entity;
use Illuminate\Foundation\Events\Dispatchable;

class EntitySuspended
{
    use Dispatchable;

    public function __construct(public readonly Entity $entity) {}
}
