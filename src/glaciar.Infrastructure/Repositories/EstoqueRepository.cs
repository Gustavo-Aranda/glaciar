using Microsoft.EntityFrameworkCore;
using glaciar.Domain.Entities.Catalogos;
using glaciar.Domain.Interfaces.Repositories;
using glaciar.Infrastructure.Data;

namespace glaciar.Infrastructure.Repositories
{
    public class EstoqueRepository : IEstoqueRepository
    {
        private readonly ApplicationDbContext _context;

        public EstoqueRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<Estoque?> GetByIdComProdutoAsync(int estoqueId)
        {
            return await _context.Estoques
                .Include(e => e.Produto)
                .FirstOrDefaultAsync(e => e.Id == estoqueId);
        }

        public async Task<bool> BaixarEstoqueAsync(int estoqueId, int quantidade)
        {
            var agora = DateTime.UtcNow;

            // UPDATE condicional: só decrementa se ainda houver saldo no instante da baixa.
            var linhasAfetadas = await _context.Estoques
                .Where(e => e.Id == estoqueId && e.Quantidade >= quantidade)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(e => e.Quantidade, e => e.Quantidade - quantidade)
                    .SetProperty(e => e.UpdatedAt, agora));

            if (linhasAfetadas == 1)
            {
                var rastreado = _context.ChangeTracker.Entries<Estoque>()
                    .FirstOrDefault(e => e.Entity.Id == estoqueId);
                if (rastreado != null)
                {
                    rastreado.Entity.Quantidade = Math.Max(0, rastreado.Entity.Quantidade - quantidade);
                    rastreado.Property(e => e.Quantidade).IsModified = false;
                }

                await _context.RegistrarLogDiretoAsync(
                    nameof(Estoque),
                    estoqueId.ToString(),
                    "Alteracao",
                    new { Acao = "BaixaEstoque", Quantidade = -quantidade });
            }

            return linhasAfetadas == 1;
        }

        public async Task ReporEstoqueAsync(int estoqueId, int quantidade)
        {
            if (quantidade <= 0) return;

            var agora = DateTime.UtcNow;
            var linhasAfetadas = await _context.Estoques
                .Where(e => e.Id == estoqueId)
                .ExecuteUpdateAsync(s => s
                    .SetProperty(e => e.Quantidade, e => e.Quantidade + quantidade)
                    .SetProperty(e => e.UpdatedAt, agora));

            var rastreado = _context.ChangeTracker.Entries<Estoque>()
                .FirstOrDefault(e => e.Entity.Id == estoqueId);
            if (rastreado != null)
            {
                rastreado.Entity.Quantidade += quantidade;
                rastreado.Property(e => e.Quantidade).IsModified = false;
            }

            if (linhasAfetadas > 0)
            {
                await _context.RegistrarLogDiretoAsync(
                    nameof(Estoque),
                    estoqueId.ToString(),
                    "Alteracao",
                    new { Acao = "ReposicaoEstoque", Quantidade = +quantidade });
            }
        }
    }
}
