namespace glaciar.Application.DTOs.Clientes
{
    public class UsuarioCreateDTO
    {
        public string Nome { get; set; } = string.Empty;
        public string Sobrenome { get; set; } = string.Empty;
        public string Cpf { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string TipoTelefone { get; set; } = "Celular";
        public string Telefone { get; set; } = string.Empty;
        public string Genero { get; set; } = string.Empty;
        public DateOnly? DataNascimento { get; set; }
        public string Senha { get; set; } = string.Empty;
        public string ConfirmacaoSenha { get; set; } = string.Empty;
    }
}