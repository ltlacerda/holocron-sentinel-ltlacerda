<?php

namespace App\Enums;

enum EventType: string
{
    case Info = 'info';
    case Warning = 'warning';
    case Critical = 'critical';
}
