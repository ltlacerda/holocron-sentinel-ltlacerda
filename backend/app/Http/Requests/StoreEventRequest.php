<?php

namespace App\Http\Requests;

use App\Enums\EventType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'entity_id' => ['required', 'uuid', 'exists:entities,id'],
            'external_id' => ['required', 'string', 'max:255'],
            'type' => ['required', Rule::enum(EventType::class)],
            'payload' => ['present', 'array'],
        ];
    }
}
