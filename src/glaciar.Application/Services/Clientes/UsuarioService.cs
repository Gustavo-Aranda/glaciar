using glaciar.Application.DTOs.Clientes;
using glaciar.Application.DTOs.Enderecos;
using glaciar.Application.Interfaces.Services;
using glaciar.Application.Mappings;
using glaciar.Domain.Entities.Clientes;
using glaciar.Domain.Entities.Clientes.Enum;
using glaciar.Domain.Exceptions;
using glaciar.Domain.Interfaces.Repositories;
using glaciar.Domain.Interfaces.Security;
using glaciar.Domain.Validators;
using System.ComponentModel.DataAnnotations;
using System.Globalization;

namespace glaciar.Application.Services.Clientes
{
    public class UsuarioService : IUsuarioService
    {
        private readonly IUsuarioRepository _usuarioRepository;
        private readonly IPasswordHasher _hasher;
        private readonly IEnderecoService _enderecoService;
        private readonly IUnitOfWork _unitOfWork;

        public UsuarioService(
            IUsuarioRepository usuarioRepository,
            IPasswordHasher hasher,
            IEnderecoService enderecoService,
            IUnitOfWork unitOfWork)
        {
            _usuarioRepository = usuarioRepository;
            _hasher = hasher;
            _enderecoService = enderecoService;
            _unitOfWork = unitOfWork;
        }

        public async Task<UsuarioResponseDTO> CreateUsuarioAsync(UsuarioCreateDTO dto, TipoUsuario tipoUsuario = TipoUsuario.CLI)
        {
            ValidarDadosObrigatorios(
                dto.Nome, dto.Sobrenome, dto.Email,
                dto.TipoTelefone, dto.Genero, dto.DataNascimento,
                dto.Senha, dto.ConfirmacaoSenha,
                tipoUsuario, senhaObrigatoria: true);

            var cpf = CpfValidator.Normalizar(dto.Cpf);
            var email = NormalizarEmail(dto.Email);
            var telefone = NormalizarTelefone(dto.Telefone);

            await ValidarDadosCadastraisAsync(cpf, email);
            ValidarTelefone(telefone, dto.TipoTelefone);
            ValidarEnderecosObrigatoriosCadastro(dto, tipoUsuario);

            var usuario = new Usuario
            {
                Nome = CapitalizarNome(dto.Nome),
                Sobrenome = CapitalizarNome(dto.Sobrenome),
                Cpf = cpf,
                Email = email,
                TipoTelefone = dto.TipoTelefone.Trim(),
                Telefone = telefone,
                Genero = dto.Genero.Trim(),
                DataNascimento = dto.DataNascimento!.Value,
                SenhaHash = _hasher.Hash(dto.Senha),
                TipoUsuario = tipoUsuario
            };

            await _unitOfWork.BeginTransactionAsync();
            try
            {
                await _usuarioRepository.AddAsync(usuario);
                await RegistrarEnderecosIniciaisAsync(usuario.Id, dto);
                await _unitOfWork.CommitAsync();

                return ClientesMapper.ParaUsuario(usuario);
            }
            catch
            {
                await _unitOfWork.RollbackAsync();
                throw;
            }
        }

        public async Task<UsuarioResponseDTO> LoginAsync(UsuarioLoginDTO dto)
        {
            var email = NormalizarEmail(dto.Email);
            var usuario = await _usuarioRepository.GetByEmailAsync(email);

            if (usuario == null || !_hasher.Verify(dto.Senha, usuario.SenhaHash))
            {
                throw new DomainValidationException("E-mail ou senha inválidos.");
            }

            if (!usuario.Ativo)
            {
                throw new DomainValidationException("Esta conta está inativada. Entre em contato com o suporte.");
            }

            return ClientesMapper.ParaUsuario(usuario);
        }

        public async Task<IEnumerable<UsuarioResponseDTO>> GetUsuariosAsync()
        {
            var usuarios = await _usuarioRepository.GetAllAsync();
            
            return usuarios.Select(ClientesMapper.ParaUsuario).ToList();
        }

        public async Task<UsuarioResponseDTO> GetUsuarioAsync(int id)
        {
            var usuario = await ObterUsuarioAsync(id);

            return ClientesMapper.ParaUsuario(usuario);
        }

        public async Task<UsuarioResponseDTO> AtualizarUsuarioAsync(int id, UsuarioAdminUpdateDTO dto)
        {
            var usuario = await ObterUsuarioAsync(id);

            ValidarDadosObrigatorios(
                dto.Nome, dto.Sobrenome, dto.Email,
                dto.TipoTelefone, dto.Genero, dto.DataNascimento,
                dto.Senha, dto.ConfirmacaoSenha,
                dto.TipoUsuario, senhaObrigatoria: false);

            var cpf = CpfValidator.Normalizar(dto.Cpf);
            var email = NormalizarEmail(dto.Email);
            var telefone = NormalizarTelefone(dto.Telefone);

            await ValidarDadosCadastraisAsync(cpf, email, id);
            ValidarTelefone(telefone, dto.TipoTelefone);

            AplicarDadosPessoaisESenha(usuario, dto, email, telefone);
            usuario.Cpf = cpf;
            usuario.TipoUsuario = dto.TipoUsuario;

            await _usuarioRepository.UpdateAsync(usuario);
            return ClientesMapper.ParaUsuario(usuario);
        }

        public async Task<UsuarioResponseDTO> AtualizarPerfilAsync(int id, UsuarioPerfilUpdateDTO dto)
        {
            var usuario = await ObterUsuarioAsync(id);
            var email = NormalizarEmail(dto.Email);
            var telefone = NormalizarTelefone(dto.Telefone);

            ValidarDadosObrigatorios(
                dto.Nome,
                dto.Sobrenome,
                email,
                dto.TipoTelefone,
                dto.Genero,
                dto.DataNascimento,
                dto.Senha,
                dto.ConfirmacaoSenha,
                usuario.TipoUsuario,
                senhaObrigatoria: false);
            ValidarTelefone(telefone, dto.TipoTelefone);

            var usuarioEmail = await _usuarioRepository.GetByEmailAsync(email);
            if (usuarioEmail != null && usuarioEmail.Id != id)
                throw new DomainValidationException("Email já cadastrado.");

            AplicarDadosPessoaisESenha(usuario, dto, email, telefone);

            await _usuarioRepository.UpdateAsync(usuario);
            return ClientesMapper.ParaUsuario(usuario);
        }

        public async Task ExcluirUsuarioAsync(int id)
        {
            var usuario = await ObterUsuarioAsync(id);

            await _usuarioRepository.DeleteAsync(usuario);
        }

        public async Task<UsuarioResponseDTO> AlterarStatusUsuarioAsync(int id, bool ativo)
        {
            var usuario = await ObterUsuarioAsync(id);

            usuario.Ativo = ativo;
            await _usuarioRepository.UpdateAsync(usuario);

            return ClientesMapper.ParaUsuario(usuario);
        }

        public async Task<bool> EhAdminAsync(int usuarioId)
        {
            var usuario = await _usuarioRepository.GetByIdAsync(usuarioId);
            return usuario == null || usuario.TipoUsuario == TipoUsuario.ADM;
        }

        private async Task<Usuario> ObterUsuarioAsync(int id)
        {
            var usuario = await _usuarioRepository.GetByIdAsync(id);
            if (usuario == null)
                throw new DomainValidationException("Usuário não encontrado no sistema.");

            return usuario;
        }

        private async Task ValidarDadosCadastraisAsync(string cpf, string email, int? usuarioId = null)
        {
            if (!CpfValidator.IsValido(cpf))
                throw new DomainValidationException("CPF inválido.");

            var usuarioCpf = await _usuarioRepository.GetByCPFAsync(cpf);
            if (usuarioCpf != null && usuarioCpf.Id != usuarioId)
                throw new DomainValidationException("CPF já cadastrado.");

            var usuarioEmail = await _usuarioRepository.GetByEmailAsync(email);
            if (usuarioEmail != null && usuarioEmail.Id != usuarioId)
                throw new DomainValidationException("Email já cadastrado.");
        }

        private static void ValidarDadosObrigatorios(
            string nome,
            string sobrenome,
            string email,
            string tipoTelefone,
            string genero,
            DateOnly? dataNascimento,
            string senha,
            string confirmacaoSenha,
            TipoUsuario tipoUsuario,
            bool senhaObrigatoria = true)
        {
            if (string.IsNullOrWhiteSpace(nome) || nome.Trim().Length > 100)
                throw new DomainValidationException("Nome é obrigatório e deve ter até 100 caracteres.");

            if (string.IsNullOrWhiteSpace(sobrenome) || sobrenome.Trim().Length > 100)
                throw new DomainValidationException("Sobrenome é obrigatório e deve ter até 100 caracteres.");

            if (!new EmailAddressAttribute().IsValid(email?.Trim()))
                throw new DomainValidationException("Email inválido.");

            if (string.IsNullOrWhiteSpace(tipoTelefone) || tipoTelefone.Trim().Length > 20)
                throw new DomainValidationException("O tipo de telefone é obrigatório.");

            if (string.IsNullOrWhiteSpace(genero) || genero.Trim().Length > 30)
                throw new DomainValidationException("O gênero é obrigatório.");

            if (!dataNascimento.HasValue)
                throw new DomainValidationException("A data de nascimento é obrigatória.");

            var hoje = DateOnly.FromDateTime(DateTime.UtcNow);
            if (dataNascimento.Value > hoje || dataNascimento.Value.Year < 1900)
                throw new DomainValidationException("A data de nascimento informada é inválida.");

            if (!Enum.IsDefined(tipoUsuario))
                throw new DomainValidationException("Tipo de usuário inválido.");

            var informouAlgumaSenha = !string.IsNullOrWhiteSpace(senha) || !string.IsNullOrWhiteSpace(confirmacaoSenha);
            if (senhaObrigatoria || informouAlgumaSenha)
            {
                ValidarSenhaForteEConfirmacao(senha, confirmacaoSenha);
            }
        }

        private static void ValidarSenhaForteEConfirmacao(string? senha, string? confirmacaoSenha)
        {
            if (string.IsNullOrWhiteSpace(senha))
                throw new DomainValidationException("Senha é obrigatória.");

            if (senha.Length > 255)
                throw new DomainValidationException("Senha deve ter até 255 caracteres.");

            if (senha != confirmacaoSenha)
                throw new DomainValidationException("A confirmação de senha não confere com a senha informada.");

            var temTamanhoMinimo = senha.Length >= 8;
            var temMaiuscula = senha.Any(char.IsUpper);
            var temMinuscula = senha.Any(char.IsLower);
            var temEspecial = senha.Any(c => !char.IsLetterOrDigit(c) && !char.IsWhiteSpace(c));

            if (!temTamanhoMinimo || !temMaiuscula || !temMinuscula || !temEspecial)
            {
                throw new DomainValidationException(
                    "A senha deve ter pelo menos 8 caracteres, incluindo letras maiúsculas, minúsculas e caracteres especiais.");
            }
        }

        private static void ValidarEnderecosObrigatoriosCadastro(UsuarioCreateDTO dto, TipoUsuario tipoUsuario)
        {
            if (tipoUsuario != TipoUsuario.CLI) return;

            if (dto.EnderecoResidencial == null)
                throw new DomainValidationException("O endereço residencial é obrigatório para o cadastro do cliente.");

            var temEntrega = dto.EnderecoResidencial.EhEntrega || dto.EnderecoEntrega != null;
            if (!temEntrega)
                throw new DomainValidationException("É obrigatório registrar ao menos um endereço de entrega.");

            var temCobranca = dto.EnderecoResidencial.EhCobranca || dto.EnderecoCobranca != null;
            if (!temCobranca)
                throw new DomainValidationException("É obrigatório registrar ao menos um endereço de cobrança.");
        }

        private async Task RegistrarEnderecosIniciaisAsync(int usuarioId, UsuarioCreateDTO dto)
        {
            if (dto.EnderecoResidencial != null)
            {
                dto.EnderecoResidencial.UsuarioId = usuarioId;
                dto.EnderecoResidencial.Padrao = true;
                if (string.IsNullOrWhiteSpace(dto.EnderecoResidencial.Apelido))
                    dto.EnderecoResidencial.Apelido = "Residencial";

                await _enderecoService.CreateEnderecoAsync(dto.EnderecoResidencial);
            }

            if (dto.EnderecoEntrega != null)
            {
                dto.EnderecoEntrega.UsuarioId = usuarioId;
                dto.EnderecoEntrega.EhEntrega = true;
                if (string.IsNullOrWhiteSpace(dto.EnderecoEntrega.Apelido))
                    dto.EnderecoEntrega.Apelido = "Entrega";

                await _enderecoService.CreateEnderecoAsync(dto.EnderecoEntrega);
            }

            if (dto.EnderecoCobranca != null)
            {
                dto.EnderecoCobranca.UsuarioId = usuarioId;
                dto.EnderecoCobranca.EhCobranca = true;
                if (string.IsNullOrWhiteSpace(dto.EnderecoCobranca.Apelido))
                    dto.EnderecoCobranca.Apelido = "Cobrança";

                await _enderecoService.CreateEnderecoAsync(dto.EnderecoCobranca);
            }
        }

        private void AplicarDadosPessoaisESenha(
            Usuario usuario,
            UsuarioPerfilUpdateDTO dto,
            string email,
            string telefone)
        {
            usuario.Nome = CapitalizarNome(dto.Nome);
            usuario.Sobrenome = CapitalizarNome(dto.Sobrenome);
            usuario.Email = email;
            usuario.TipoTelefone = dto.TipoTelefone.Trim();
            usuario.Telefone = telefone;
            usuario.Genero = dto.Genero.Trim();
            usuario.DataNascimento = dto.DataNascimento!.Value;

            if (!string.IsNullOrWhiteSpace(dto.Senha))
                usuario.SenhaHash = _hasher.Hash(dto.Senha);
        }

        private static string NormalizarEmail(string email)
        {
            return (email ?? string.Empty).Trim().ToLowerInvariant();
        }

        private static string NormalizarTelefone(string telefone)
        {
            return new string((telefone ?? string.Empty).Where(char.IsDigit).ToArray());
        }

        private static void ValidarTelefone(string telefone, string tipoTelefone)
        {
            if (telefone.Length is < 10 or > 11)
                throw new DomainValidationException("Telefone inválido. Informe DDD e número.");

            if (string.Equals(tipoTelefone?.Trim(), "Fixo", StringComparison.OrdinalIgnoreCase) && telefone.Length != 10)
                throw new DomainValidationException("Telefone fixo deve conter DDD e 8 dígitos.");

            if (string.Equals(tipoTelefone?.Trim(), "Celular", StringComparison.OrdinalIgnoreCase) && telefone.Length != 11)
                throw new DomainValidationException("Telefone celular deve conter DDD e 9 dígitos.");
        }

        private static string CapitalizarNome(string nome)
        {
            var texto = nome.Trim().ToLower(new CultureInfo("pt-BR"));
            return new CultureInfo("pt-BR").TextInfo.ToTitleCase(texto);
        }

    }
}