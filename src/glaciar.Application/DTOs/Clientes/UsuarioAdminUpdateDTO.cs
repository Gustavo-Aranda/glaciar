using glaciar.Domain.Entities.Clientes.Enum;

namespace glaciar.Application.DTOs.Clientes
{
    public class UsuarioAdminUpdateDTO : UsuarioPerfilUpdateDTO
    {
        public string Cpf { get; set; } = string.Empty;
        public TipoUsuario TipoUsuario { get; set; }
    }
}
