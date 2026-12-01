using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using glaciar.Domain.Entities.Catalogos;
using glaciar.Domain.Entities.Clientes;
using glaciar.Domain.Entities.Logisticas;
using glaciar.Domain.Entities.Vendas;

namespace glaciar.Infrastructure.Data
{
    public class ApplicationDbContext : DbContext
    {
        private bool _registrandoAuditoria;

        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
        {
        }

        /// <summary>
        /// Identificador do usuário autenticado na requisição HTTP atual (preenchido pelo pipeline da API).
        /// </summary>
        public int? UsuarioResponsavelId { get; set; }
        
        // Catálogo
        public DbSet<Produto> Produtos { get; set; }
        public DbSet<Estoque> Estoques { get; set; }
        public DbSet<Categoria> Categorias { get; set; }
        public DbSet<CategoriaProduto> CategoriasProdutos { get; set; }
        
        // Clientes e Auditoria
        public DbSet<Usuario> Usuarios { get; set; }
        public DbSet<Endereco> Enderecos { get; set; }
        public DbSet<UsuarioEndereco> UsuariosEnderecos { get; set; }
        public DbSet<Cartao> Cartoes { get; set; }
        public DbSet<UsuarioCartao> UsuariosCartoes { get; set; }
        public DbSet<ChatbotFeedback> ChatbotFeedbacks { get; set; }
        public DbSet<LogTransacao> LogsTransacoes { get; set; }
        
        // Logística
        public DbSet<Devolucao> Devolucoes { get; set; }
        public DbSet<Entrega> Entregas { get; set; }

        // Vendas
        public DbSet<Pedido> Pedidos { get; set; }
        public DbSet<PedidoProduto> PedidosProdutos { get; set; }
        public DbSet<Cupom> Cupons { get; set; }
        public DbSet<PedidoCupom> PedidosCupons { get; set; }
        public DbSet<Pagamento> Pagamentos { get; set; }
        public DbSet<Notificacao> Notificacoes { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Enum do Catálogo - Tipo de Produto
            modelBuilder.Entity<Produto>()
                .Property(p => p.Tipo)
                .HasConversion<string>(); 

            // Enum do Cliente - Bandeira do Cartão
            modelBuilder.Entity<Cartao>()
                .Property(c => c.Bandeira)
                .HasConversion<string>();

            // Enum do Cliente - Estado
            modelBuilder.Entity<Endereco>()
                .Property(e => e.Estado)
                .HasConversion<string>();
            
            // Enum de Vendas - Status
            // IsConcurrencyToken: todo UPDATE de Pedido inclui "AND Status = <valor lido>".
            // Funciona como compare-and-set da máquina de estados: duas transições concorrentes
            // a partir do mesmo status nunca são aplicadas ambas (não altera o schema do banco).
            modelBuilder.Entity<Pedido>()
                .Property(p => p.Status)
                .HasConversion<string>()
                .IsConcurrencyToken();

            // Enum de Pagamento - Status
            modelBuilder.Entity<Pagamento>()
                .Property(p => p.Status)
                .HasConversion<string>();

            // Enum de Pagamento - Método
            modelBuilder.Entity<Pagamento>()
                .Property(p => p.Metodo)
                .HasConversion<string>();

            // Enum de Entrega - Status
            modelBuilder.Entity<Entrega>()
                .Property(e => e.Status)
                .HasConversion<string>();

            // Enum de Devolucao - Status 
            modelBuilder.Entity<Devolucao>()
                .Property(p => p.Status)
                .HasConversion<string>();
                
            // Enum do Cliente - Tipo
            modelBuilder.Entity<Usuario>()
                .Property(u => u.TipoUsuario)
                .HasConversion<string>();

            modelBuilder.Entity<Cartao>()
                .HasMany(c => c.UsuariosVinculados)
                .WithOne(uc => uc.Cartao)
                .HasForeignKey(uc => uc.CartaoId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<Usuario>()
                .HasMany(u => u.CartoesVinculados)
                .WithOne(uc => uc.Usuario)
                .HasForeignKey(uc => uc.UsuarioId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<UsuarioCartao>()
                .HasIndex(uc => new { uc.UsuarioId, uc.CartaoId })
                .IsUnique();

            modelBuilder.Entity<PedidoCupom>()
                .HasIndex(pc => new { pc.PedidoId, pc.CupomId })
                .IsUnique();

            modelBuilder.Entity<Pedido>()
                .HasMany(p => p.Devolucoes)
                .WithOne(d => d.Pedido)
                .HasForeignKey(d => d.PedidoId);

            modelBuilder.Entity<ChatbotFeedback>()
                .HasOne(cf => cf.Usuario)
                .WithMany()
                .HasForeignKey(cf => cf.UsuarioId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<ChatbotFeedback>()
                .HasIndex(cf => cf.UsuarioId);

            modelBuilder.Entity<ChatbotFeedback>()
                .HasIndex(cf => cf.Util);

            modelBuilder.Entity<LogTransacao>()
                .HasIndex(l => l.DataHora);

            modelBuilder.Entity<LogTransacao>()
                .HasIndex(l => l.UsuarioId);
        }

        // =====================================================================
        // AUDITORIA AUTOMÁTICA DE OPERAÇÕES DE ESCRITA (RNF0012)
        // =====================================================================
        public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            if (_registrandoAuditoria)
            {
                return await base.SaveChangesAsync(cancellationToken);
            }

            var agora = DateTime.UtcNow;
            var capturasAlteracao = new List<(EntityEntry Entry, Dictionary<string, object?> Alteracoes)>();
            var capturasInsercao = new List<(EntityEntry Entry, Dictionary<string, object?> Valores)>();

            foreach (var entry in ChangeTracker.Entries().ToList())
            {
                if (entry.Entity is LogTransacao) continue;

                if (entry.State == EntityState.Modified)
                {
                    var alteracoes = new Dictionary<string, object?>();
                    foreach (var prop in entry.Properties)
                    {
                        if (!prop.IsModified) continue;
                        var antes = prop.OriginalValue;
                        var depois = prop.CurrentValue;
                        if (Equals(antes, depois)) continue;

                        alteracoes[prop.Metadata.Name] = EhCampoSensivel(prop.Metadata.Name)
                            ? new { Antes = "***", Depois = "***" }
                            : new { Antes = antes, Depois = depois };
                    }

                    if (alteracoes.Count > 0)
                    {
                        capturasAlteracao.Add((entry, alteracoes));
                    }
                }
                else if (entry.State == EntityState.Added)
                {
                    var valores = new Dictionary<string, object?>();
                    foreach (var prop in entry.Properties)
                    {
                        if (prop.IsTemporary) continue;
                        valores[prop.Metadata.Name] = EhCampoSensivel(prop.Metadata.Name)
                            ? "***"
                            : prop.CurrentValue;
                    }

                    capturasInsercao.Add((entry, valores));
                }
            }

            var linhasAfetadas = await base.SaveChangesAsync(cancellationToken);

            if (capturasAlteracao.Count == 0 && capturasInsercao.Count == 0)
            {
                return linhasAfetadas;
            }

            var logs = new List<LogTransacao>(capturasAlteracao.Count + capturasInsercao.Count);

            foreach (var (entry, alteracoes) in capturasAlteracao)
            {
                logs.Add(new LogTransacao
                {
                    DataHora = agora,
                    UsuarioId = ResolverUsuarioDaEntrada(entry),
                    Entidade = entry.Metadata.ClrType.Name,
                    ChavePrimaria = ObterChavePrimaria(entry),
                    Operacao = "Alteracao",
                    DadosAlterados = JsonSerializer.Serialize(alteracoes)
                });
            }

            foreach (var (entry, valores) in capturasInsercao)
            {
                foreach (var prop in entry.Properties.Where(p => p.Metadata.IsPrimaryKey()))
                {
                    valores[prop.Metadata.Name] = prop.CurrentValue;
                }

                logs.Add(new LogTransacao
                {
                    DataHora = agora,
                    UsuarioId = ResolverUsuarioDaEntrada(entry),
                    Entidade = entry.Metadata.ClrType.Name,
                    ChavePrimaria = ObterChavePrimaria(entry),
                    Operacao = "Insercao",
                    DadosAlterados = JsonSerializer.Serialize(valores)
                });
            }

            _registrandoAuditoria = true;
            try
            {
                LogsTransacoes.AddRange(logs);
                await base.SaveChangesAsync(cancellationToken);
            }
            finally
            {
                _registrandoAuditoria = false;
            }

            return linhasAfetadas;
        }

        /// <summary>
        /// Registra auditoria para operações ExecuteUpdateAsync que não passam pelo ChangeTracker,
        /// participando da transação atual sem descarregar prematuramente entidades rastreadas.
        /// </summary>
        public async Task RegistrarLogDiretoAsync(
            string entidade,
            string chavePrimaria,
            string operacao,
            object dadosAlterados,
            int? usuarioId = null)
        {
            var agora = DateTime.UtcNow;
            var responsavel = usuarioId ?? UsuarioResponsavelId;
            var json = JsonSerializer.Serialize(dadosAlterados);

            await Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "LogsTransacoes" ("DataHora", "UsuarioId", "Entidade", "ChavePrimaria", "Operacao", "DadosAlterados")
                VALUES ({agora}, {responsavel}, {entidade}, {chavePrimaria}, {operacao}, {json})
                """);
        }

        private int? ResolverUsuarioDaEntrada(EntityEntry entry)
        {
            if (UsuarioResponsavelId is > 0) return UsuarioResponsavelId;

            if (entry.Entity is Usuario u && u.Id > 0)
            {
                return u.Id;
            }

            var propUsuarioId = entry.Properties.FirstOrDefault(p => p.Metadata.Name == "UsuarioId");
            if (propUsuarioId?.CurrentValue is int uid && uid > 0)
            {
                return uid;
            }

            return null;
        }

        private static string ObterChavePrimaria(EntityEntry entry)
        {
            var pks = entry.Properties
                .Where(p => p.Metadata.IsPrimaryKey())
                .Select(p => p.CurrentValue?.ToString() ?? string.Empty)
                .ToList();

            return pks.Count > 0 ? string.Join(",", pks) : "0";
        }

        private static bool EhCampoSensivel(string nomePropriedade) =>
            string.Equals(nomePropriedade, "SenhaHash", StringComparison.OrdinalIgnoreCase);
    }
}