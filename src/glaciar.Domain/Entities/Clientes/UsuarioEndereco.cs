using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace glaciar.Domain.Entities.Clientes
{
    public class UsuarioEndereco
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public int UsuarioId { get; set; }
        [ForeignKey("UsuarioId")]
        public Usuario Usuario { get; set; } = null!;

        [Required]
        public int EnderecoId { get; set; }
        [ForeignKey("EnderecoId")]
        public Endereco Endereco { get; set; } = null!;

        [Required]
        [MaxLength(50)]
        public string Apelido { get; set; } = null!;
        [Required]
        public bool Padrao { get; set; }

        [Required]
        public bool EhEntrega { get; set; } = true;

        [Required]
        public bool EhCobranca { get; set; } = true;

        [Required]
        public bool Ativo { get; set; }
    }
}