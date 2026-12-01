using glaciar.Domain.Entities.Clientes.Enum;

namespace glaciar.Application.DTOs.Clientes
{
    public class UsuarioAdminCreateDTO : UsuarioCreateDTO
    {
        public TipoUsuario TipoUsuario { get; set; }
    }
}