<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class KeepAliveDatabase extends Command
{
    protected $signature = 'db:keepalive';
    protected $description = 'Faz uma query leve para manter a conexão com a Aiven ativa';

    public function handle(): int
    {
        try {
            DB::select('SELECT 1');
            $this->info('Banco ativo.');
            return self::SUCCESS;
        } catch (\Throwable $e) {
            $this->error('Erro ao acessar o banco: ' . $e->getMessage());
            return self::FAILURE;
        }
    }
}