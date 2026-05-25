<?php

namespace App\Enums;

enum EntityStatus: string
{
    case Active = 'active';
    case Suspended = 'suspended';
}
