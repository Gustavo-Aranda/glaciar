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
        }
    }
}