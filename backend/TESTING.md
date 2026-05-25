# Testes — Holocron Sentinel Backend

## Ambiente

Os testes rodam contra **PostgreSQL** (mesmo banco de dados da aplicação), garantindo que comportamentos como `SELECT FOR UPDATE` sejam validados corretamente.

O banco de teste é isolado do banco principal via `DB_DATABASE=holocron_testing` (configurado em `phpunit.xml`). As demais variáveis de conexão (`DB_HOST`, `DB_USERNAME`, `DB_PASSWORD`) são lidas do `.env`.

### Setup (uma vez só)

```bash
psql -U holocron -c "CREATE DATABASE holocron_testing;"
```

## Executar os testes

```bash
cd backend

# Todos os testes
php artisan test

# Em paralelo (mais rápido)
php artisan test --parallel

# Com nome de cada teste
php artisan test --verbose
```

## Arquivos de teste

| Arquivo | O que valida |
|---|---|
| `tests/Feature/EntityTest.php` | Endpoints HTTP de entidades (criar, listar, ranking) |
| `tests/Feature/EventTest.php` | Endpoints HTTP de eventos (criar, idempotência, suspensão, validação) |
| `tests/Feature/ConcurrencyTest.php` | Idempotência sob carga, limites de suspensão, `SELECT FOR UPDATE`, integridade transacional |
| `tests/Feature/PerformanceTest.php` | Prevenção de N+1, paginação, filtro de 7 dias do ranking |
| `tests/Feature/EntityServiceTest.php` | `EntityService` diretamente — sem camada HTTP |
| `tests/Feature/EventServiceTest.php` | `EventService` diretamente — sem camada HTTP |

## Executar um arquivo específico

```bash
php artisan test tests/Feature/ConcurrencyTest.php
php artisan test tests/Feature/PerformanceTest.php
php artisan test tests/Feature/EntityServiceTest.php
php artisan test tests/Feature/EventServiceTest.php
```

## Filtrar por nome

```bash
php artisan test --filter="idempotência"
php artisan test --filter="suspensão"
php artisan test --filter="ranking"
php artisan test --filter="ConcurrencyTest|PerformanceTest"
```

## Skip condicional

| Teste | Condição para rodar |
|---|---|
| `GET /api/events/stream` | Redis disponível — sobe automaticamente com `docker-compose up` |

O teste de SSE detecta o Redis automaticamente: se estiver disponível, roda; se não estiver, é pulado com a mensagem de motivo.

```bash
# Subir Redis (e demais serviços)
docker-compose up -d redis

# Rodar os testes — o SSE será executado desta vez
php artisan test
```

## Cobertura de regras de negócio

| Regra | Coberta por |
|---|---|
| RN-01: entidade inicia `active` com count zero | `EntityTest`, `EntityServiceTest` |
| RN-02: suspensas retornam 409 | `EventTest`, `ConcurrencyTest`, `EventServiceTest` |
| RN-03: `critical` incrementa `critical_events_count` | `EventTest`, `EventServiceTest` |
| RN-04: suspensão automática ao atingir o limite | `EventTest`, `ConcurrencyTest`, `EventServiceTest` |
| RN-05: `external_id` único — duplicata retorna 200 | `EventTest`, `ConcurrencyTest`, `EventServiceTest` |
| RN-06: incremento + suspensão em transação atômica com `SELECT FOR UPDATE` | `ConcurrencyTest` |
