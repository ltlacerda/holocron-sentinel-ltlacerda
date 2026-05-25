<?php

namespace App\Exceptions;

use Exception;

class EntitySuspendedException extends Exception
{
    public function __construct()
    {
        parent::__construct('Entity is suspended and cannot accept new events.');
    }
}
