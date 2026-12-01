using System.ComponentModel.DataAnnotations;

namespace glaciar.Domain.Entities.Clientes
{
    /// <summary>
    /// Registro de auditoria para operações de escrita (Inserção e Alteração) — RNF0012.
    /// </summary>
    public class LogTransacao
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public DateTime DataHora { get; set; } = DateTime.UtcNow;

        /// <summary>Usuário responsável pela operação (nulo em rotinas automáticas do sistema).</summary>
        public int? UsuarioId { get; set; }

        [Required]
        [MaxLength(80)]
        public string Entidade { get; set; } = null!;

        [Required]
        [MaxLength(80)]
        public string ChavePrimaria { get; set; } = null!;

        [Required]
        [MaxLength(20)]
        public string Operacao { get; set; } = null!;

        [Required]
        public string DadosAlterados { get; set; } = null!;
    }
}
