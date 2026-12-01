using System.ComponentModel.DataAnnotations;
using glaciar.Domain.Entities.Clientes.Enum;
using glaciar.Domain.Entities.Vendas;

namespace glaciar.Domain.Entities.Clientes
{
    public class Endereco
    {
        [Key]
        public int Id { get; set; }

        [Required]
        [MaxLength(8)]
        public string Cep { get; set; } = null!;

        [Required]
        [MaxLength(30)]
        public string TipoResidencia { get; set; } = "Casa";

        [Required]
        [MaxLength(30)]
        public string TipoLogradouro { get; set; } = "Rua";

        [Required]
        [MaxLength(100)]
        public string Logradouro { get; set; } = null!;

        [Required]
        [MaxLength(100)]
        public string Bairro { get; set; } = null!;

        [Required]
        [MaxLength(10)]
        public string Numero { get; set; } = null!;

        [MaxLength(100)]
        public string? Complemento { get; set; }

        [Required]
        [MaxLength(100)]
        public string Cidade { get; set; } = null!;

        [Required]
        public Estados Estado { get; set; }

        [Required]
        [MaxLength(60)]
        public string Pais { get; set; } = "Brasil";

        public ICollection<UsuarioEndereco> UsuariosVinculados { get; set; } = new List<UsuarioEndereco>();
        public ICollection<Pedido> Pedidos { get; set; } = new List<Pedido>();
    }
}