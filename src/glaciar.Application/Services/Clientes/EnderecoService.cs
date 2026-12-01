using glaciar.Application.DTOs.Enderecos;
using glaciar.Application.Interfaces.Services;
using glaciar.Application.Mappings;
using glaciar.Domain.Entities.Clientes;
using glaciar.Domain.Entities.Clientes.Enum;
using glaciar.Domain.Exceptions;
using glaciar.Domain.Interfaces.Repositories;

namespace glaciar.Application.Services.Enderecos
{
    public class EnderecoService : IEnderecoService
    {
        private readonly IEnderecoRepository _enderecoRepository;
        private readonly IUsuarioRepository _usuarioRepository;
        private readonly IUsuarioEnderecoRepository _usuarioEnderecoRepository;
        private readonly IPedidoRepository _pedidoRepository;

        public EnderecoService(
            IEnderecoRepository enderecoRepository, 
            IUsuarioRepository usuarioRepository,
            IUsuarioEnderecoRepository usuarioEnderecoRepository,
            IPedidoRepository pedidoRepository)
        {
            _enderecoRepository = enderecoRepository;
            _usuarioRepository = usuarioRepository;
            _usuarioEnderecoRepository = usuarioEnderecoRepository;
            _pedidoRepository = pedidoRepository;
        }

        // ==========================================
        // CREATE: Orquestração Limpa e Semântica
        // ==========================================
        public async Task<EnderecoResponseDTO> CreateEnderecoAsync(EnderecoCreateDTO dto)
        {
            dto.Cep = NormalizarCep(dto.Cep);
            ValidarDadosEndereco(
                dto.Cep, dto.TipoResidencia, dto.TipoLogradouro, dto.Logradouro,
                dto.Numero, dto.Bairro, dto.Cidade, dto.Estado, dto.Pais,
                dto.Apelido, dto.EhEntrega, dto.EhCobranca);
            await ValidarSeClienteExisteAsync(dto.UsuarioId);

            var enderecoFisico = await ObterOuRegistrarEnderecoFisicoAsync(dto);

            await AjustarEnderecoPadraoAnteriorAsync(dto.UsuarioId, dto.Padrao);

            await CriarVinculoDeEnderecoAsync(dto, enderecoFisico.Id);

            return ClientesMapper.ParaEndereco(enderecoFisico);
        }

        // ==========================================
        // READ: Métodos de Consulta
        // ==========================================
        public async Task<IEnumerable<UsuarioEnderecoResponseDTO>> GetEnderecoClienteAsync(int clienteId)
        {
            var vinculos = await _usuarioEnderecoRepository.GetAtivosByUsuarioIdAsync(clienteId);
            return vinculos.Select(ClientesMapper.ParaUsuarioEndereco).ToList();
        }

        public async Task<EnderecoResponseDTO?> GetEnderecoAsync(int id)
        {
            var endereco = await _enderecoRepository.GetByIdAsync(id);
            return endereco == null ? null : ClientesMapper.ParaEndereco(endereco);
        }

        // ==========================================
        // UPDATE: Regras separadas do fluxo principal
        // ==========================================
        public async Task UpdateEnderecoAsync(EnderecoUpdateDTO dto)
        {
            dto.Cep = NormalizarCep(dto.Cep);
            ValidarDadosEndereco(
                dto.Cep, dto.TipoResidencia, dto.TipoLogradouro, dto.Logradouro,
                dto.Numero, dto.Bairro, dto.Cidade, dto.Estado, dto.Pais,
                dto.Apelido, dto.EhEntrega, dto.EhCobranca);
            var vinculo = await ObterVinculoValidadoAsync(dto.UsuarioEnderecoId);

            await GarantirMinimoEnderecosClienteAsync(vinculo.UsuarioId, vinculo.Id, dto.EhEntrega, dto.EhCobranca);
            await AtualizarRegraDeEnderecoPadraoAsync(vinculo, dto.Padrao);
            
            vinculo.Apelido = dto.Apelido.Trim();
            vinculo.EhEntrega = dto.EhEntrega;
            vinculo.EhCobranca = dto.EhCobranca;

            if (vinculo.Endereco != null)
            {
                var totalVinculos = await _usuarioEnderecoRepository.CountVinculosByEnderecoIdAsync(vinculo.EnderecoId);
                var usadoEmPedido = await _pedidoRepository.ExisteComEnderecoAsync(vinculo.EnderecoId);

                // Se o Endereço estiver associado a múltiplos vínculos, não alteramos o registro original
                // para evitar efeito colateral em outros clientes. Instanciamos e persistimos um novo.
                // O mesmo vale se ele já foi usado como entrega de algum pedido: o histórico é imutável.
                if (totalVinculos > 1 || usadoEmPedido)
                {
                    var novoEndereco = new Endereco
                    {
                        Cep = dto.Cep,
                        TipoResidencia = dto.TipoResidencia.Trim(),
                        TipoLogradouro = dto.TipoLogradouro.Trim(),
                        Logradouro = dto.Logradouro.Trim(),
                        Numero = dto.Numero.Trim(),
                        Complemento = dto.Complemento?.Trim(),
                        Bairro = dto.Bairro.Trim(),
                        Cidade = dto.Cidade.Trim(),
                        Estado = dto.Estado,
                        Pais = dto.Pais.Trim()
                    };

                    await _enderecoRepository.AddAsync(novoEndereco);
                    vinculo.EnderecoId = novoEndereco.Id;
                    vinculo.Endereco = novoEndereco;
                }
                else
                {
                    AtualizarDadosFisicosDaRua(vinculo.Endereco, dto);
                    await _enderecoRepository.UpdateAsync(vinculo.Endereco);
                }
            }

            await _usuarioEnderecoRepository.UpdateAsync(vinculo);
        }

        // ==========================================
        // DELETE: O verdadeiro Soft Delete
        // ==========================================
        public async Task DisableEnderecoAsync(int usuarioEnderecoId)
        {
            var vinculo = await ObterVinculoValidadoAsync(usuarioEnderecoId);

            await GarantirMinimoEnderecosClienteAsync(vinculo.UsuarioId, vinculo.Id, manterEntrega: false, manterCobranca: false);

            vinculo.Padrao = false; 
            vinculo.Ativo = false;  

            await _usuarioEnderecoRepository.UpdateAsync(vinculo);
        }

        // ==========================================
        // CHECKOUT: Endereço de entrega
        // ==========================================
        public async Task<EnderecoResponseDTO> ObterEnderecoDoClienteAsync(int usuarioId, int usuarioEnderecoId)
        {
            var vinculo = await _usuarioEnderecoRepository.GetByIdAsync(usuarioEnderecoId);
            if (vinculo == null || vinculo.UsuarioId != usuarioId || !vinculo.Ativo || !vinculo.EhEntrega || vinculo.Endereco == null)
                throw new DomainValidationException("Endereço de entrega não encontrado para este cliente.");

            return ClientesMapper.ParaEndereco(vinculo.Endereco);
        }

        public async Task<EnderecoResponseDTO> RegistrarEnderecoDeEntregaAsync(EnderecoCreateDTO dto, bool salvarNoPerfil)
        {
            dto.Cep = NormalizarCep(dto.Cep);
            dto.EhEntrega = true;

            // Apelido só é exigido quando o endereço vai para o perfil do cliente.
            if (!salvarNoPerfil && string.IsNullOrWhiteSpace(dto.Apelido))
                dto.Apelido = "Entrega";

            ValidarDadosEndereco(
                dto.Cep, dto.TipoResidencia, dto.TipoLogradouro, dto.Logradouro,
                dto.Numero, dto.Bairro, dto.Cidade, dto.Estado, dto.Pais,
                dto.Apelido, dto.EhEntrega, dto.EhCobranca);
            await ValidarSeClienteExisteAsync(dto.UsuarioId);

            var enderecoFisico = await ObterOuRegistrarEnderecoFisicoAsync(dto);

            if (salvarNoPerfil)
            {
                await AjustarEnderecoPadraoAnteriorAsync(dto.UsuarioId, dto.Padrao);
                await CriarVinculoDeEnderecoAsync(dto, enderecoFisico.Id);
            }

            return ClientesMapper.ParaEndereco(enderecoFisico);
        }

        // ==========================================
        // MÉTODOS PRIVADOS 
        // ==========================================

        private static string NormalizarCep(string? cep) =>
            new((cep ?? string.Empty).Where(char.IsDigit).ToArray());

        private async Task ValidarSeClienteExisteAsync(int usuarioId)
        {
            var cliente = await _usuarioRepository.GetByIdAsync(usuarioId);
            if (cliente == null)
                throw new DomainValidationException("O cliente informado não existe no sistema.");
        }

        private async Task GarantirMinimoEnderecosClienteAsync(
            int usuarioId,
            int vinculoAlvoId,
            bool manterEntrega,
            bool manterCobranca)
        {
            var cliente = await _usuarioRepository.GetByIdAsync(usuarioId);
            if (cliente == null || cliente.TipoUsuario != TipoUsuario.CLI) return;

            var outrosAtivos = (await _usuarioEnderecoRepository.GetAtivosByUsuarioIdAsync(usuarioId))
                .Where(e => e.Id != vinculoAlvoId)
                .ToList();

            var teraEntrega = manterEntrega || outrosAtivos.Any(e => e.EhEntrega);
            var teraCobranca = manterCobranca || outrosAtivos.Any(e => e.EhCobranca);

            if (!teraEntrega)
                throw new DomainValidationException("O cliente deve manter ao menos um endereço de entrega ativo.");

            if (!teraCobranca)
                throw new DomainValidationException("O cliente deve manter ao menos um endereço de cobrança ativo.");
        }

        private static void ValidarDadosEndereco(
            string cep,
            string tipoResidencia,
            string tipoLogradouro,
            string logradouro,
            string numero,
            string bairro,
            string cidade,
            Estados estado,
            string pais,
            string apelido,
            bool ehEntrega,
            bool ehCobranca)
        {
            if (string.IsNullOrWhiteSpace(cep) || cep.Length != 8)
                throw new DomainValidationException("O CEP informado é inválido.");

            if (string.IsNullOrWhiteSpace(tipoResidencia) || tipoResidencia.Trim().Length > 30)
                throw new DomainValidationException("O tipo de residência é obrigatório.");

            if (string.IsNullOrWhiteSpace(tipoLogradouro) || tipoLogradouro.Trim().Length > 30)
                throw new DomainValidationException("O tipo de logradouro é obrigatório.");

            if (string.IsNullOrWhiteSpace(logradouro) || logradouro.Trim().Length > 100)
                throw new DomainValidationException("O logradouro é obrigatório.");

            if (string.IsNullOrWhiteSpace(numero) || numero.Trim().Length > 10)
                throw new DomainValidationException("O número do endereço é obrigatório.");

            if (string.IsNullOrWhiteSpace(bairro) || bairro.Trim().Length > 100)
                throw new DomainValidationException("O bairro é obrigatório.");

            if (string.IsNullOrWhiteSpace(cidade) || cidade.Trim().Length > 100)
                throw new DomainValidationException("A cidade é obrigatória.");

            if (!Enum.IsDefined(estado))
                throw new DomainValidationException("O estado informado é inválido.");

            if (string.IsNullOrWhiteSpace(pais) || pais.Trim().Length > 60)
                throw new DomainValidationException("O país é obrigatório.");

            if (string.IsNullOrWhiteSpace(apelido) || apelido.Trim().Length > 50)
                throw new DomainValidationException("O apelido do endereço é obrigatório.");

            if (!ehEntrega && !ehCobranca)
                throw new DomainValidationException("O endereço deve ser configurado para entrega, cobrança ou ambos.");
        }

        private async Task<Endereco> ObterOuRegistrarEnderecoFisicoAsync(EnderecoCreateDTO dto)
        {
            var endereco = await _enderecoRepository.BuscarPorCepENumeroAsync(
                dto.Cep,
                dto.Numero.Trim(),
                dto.Complemento,
                dto.TipoResidencia);

            if (endereco == null)
            {
                endereco = new Endereco
                {
                    Cep = dto.Cep,
                    TipoResidencia = dto.TipoResidencia.Trim(),
                    TipoLogradouro = dto.TipoLogradouro.Trim(),
                    Logradouro = dto.Logradouro.Trim(),
                    Numero = dto.Numero.Trim(),
                    Complemento = dto.Complemento?.Trim(),
                    Bairro = dto.Bairro.Trim(),
                    Cidade = dto.Cidade.Trim(),
                    Estado = dto.Estado,
                    Pais = dto.Pais.Trim()
                };
                
                await _enderecoRepository.AddAsync(endereco);
            }

            return endereco;
        }

        private async Task AjustarEnderecoPadraoAnteriorAsync(int usuarioId, bool seraPadrao)
        {
            if (seraPadrao)
            {
                await _usuarioEnderecoRepository.RemoverPadraoDoUsuarioAsync(usuarioId);
            }
        }

        private async Task CriarVinculoDeEnderecoAsync(EnderecoCreateDTO dto, int enderecoFisicoId)
        {
            var vinculo = new UsuarioEndereco
            {
                UsuarioId = dto.UsuarioId,
                EnderecoId = enderecoFisicoId,
                Apelido = dto.Apelido.Trim(),
                Padrao = dto.Padrao,
                EhEntrega = dto.EhEntrega,
                EhCobranca = dto.EhCobranca,
                Ativo = true 
            };

            await _usuarioEnderecoRepository.AddAsync(vinculo);
        }

        private async Task<UsuarioEndereco> ObterVinculoValidadoAsync(int usuarioEnderecoId)
        {
            var vinculo = await _usuarioEnderecoRepository.GetByIdAsync(usuarioEnderecoId);
            if (vinculo == null || !vinculo.Ativo)
                throw new DomainValidationException("Vínculo de endereço não encontrado.");
                
            return vinculo;
        }

        private async Task AtualizarRegraDeEnderecoPadraoAsync(UsuarioEndereco vinculo, bool novoStatusPadrao)
        {
            if (novoStatusPadrao && !vinculo.Padrao)
            {
                await _usuarioEnderecoRepository.RemoverPadraoDoUsuarioAsync(vinculo.UsuarioId);
                vinculo.Padrao = true;
            }
            else if (!novoStatusPadrao)
            {
                vinculo.Padrao = false;
            }
        }

        private static void AtualizarDadosFisicosDaRua(Endereco endereco, EnderecoUpdateDTO dto)
        {
            endereco.Cep = dto.Cep;
            endereco.TipoResidencia = dto.TipoResidencia.Trim();
            endereco.TipoLogradouro = dto.TipoLogradouro.Trim();
            endereco.Logradouro = dto.Logradouro.Trim();
            endereco.Numero = dto.Numero.Trim();
            endereco.Complemento = dto.Complemento?.Trim();
            endereco.Bairro = dto.Bairro.Trim();
            endereco.Cidade = dto.Cidade.Trim();
            endereco.Estado = dto.Estado;
            endereco.Pais = dto.Pais.Trim();
        }
    }
}