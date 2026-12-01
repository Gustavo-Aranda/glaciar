let clienteEmEdicaoId = null;
let dadosOriginaisCliente = null;

document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('modal-editar-cliente');
    const form = document.getElementById('form-editar-cliente');
    const btnClose = document.getElementById('btn-close-edit-modal');
    const btnCancel = document.getElementById('btn-cancelar-edit-modal');
    const campoCpf = document.getElementById('editar-cpf');
    const campoTelefone = document.getElementById('editar-telefone');

    if (!modal || !form) return;

    const fecharModal = () => {
        modal.classList.add('hidden');
        clienteEmEdicaoId = null;
        dadosOriginaisCliente = null;
        form.reset();
    };

    btnClose?.addEventListener('click', fecharModal);
    btnCancel?.addEventListener('click', fecharModal);
    campoCpf?.addEventListener('input', atualizarMascaraCpfEdicao);
    campoTelefone?.addEventListener('input', atualizarMascaraTelefoneEdicao);

    modal.addEventListener('click', event => {
        if (event.target === modal) fecharModal();
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();

        if (!clienteEmEdicaoId) return;

        const dados = {
            nome: capitalizarNomeEdicao(obterValorEdicao('editar-nome')),
            sobrenome: capitalizarNomeEdicao(obterValorEdicao('editar-sobrenome')),
            cpf: obterValorEdicao('editar-cpf').replace(/\D/g, ''),
            email: obterValorEdicao('editar-email').toLowerCase(),
            tipoTelefone: obterValorEdicao('editar-tipo-telefone') || 'Celular',
            telefone: obterValorEdicao('editar-telefone').replace(/\D/g, ''),
            genero: obterValorEdicao('editar-genero'),
            dataNascimento: obterValorEdicao('editar-data-nascimento'),
            senha: obterValorEdicao('editar-senha', false),
            confirmacaoSenha: obterValorEdicao('editar-confirmar-senha', false),
            tipoUsuario: Number.parseInt(obterValorEdicao('editar-tipoUsuario', false), 10)
        };

        if (!dados.nome || !dados.sobrenome || !dados.email || !dados.telefone ||
            !dados.genero || !dados.dataNascimento || !validarCPFEdicao(dados.cpf)) {
            mostrarNotificacao('Preencha os campos corretamente e informe um CPF válido.');
            return;
        }

        if (dados.telefone.length < 10 || dados.telefone.length > 11) {
            mostrarNotificacao('Informe um telefone válido com DDD.');
            return;
        }

        if (![0, 1].includes(dados.tipoUsuario)) {
            mostrarNotificacao('Selecione um tipo de conta válido.');
            return;
        }

        if (dados.senha || dados.confirmacaoSenha) {
            if (dados.senha !== dados.confirmacaoSenha) {
                mostrarNotificacao('A confirmação de senha não confere com a nova senha.');
                return;
            }
            const senhaForte = dados.senha.length >= 8 &&
                /[A-Z]/.test(dados.senha) &&
                /[a-z]/.test(dados.senha) &&
                /[^A-Za-z0-9\s]/.test(dados.senha);
            if (!senhaForte) {
                mostrarNotificacao('A senha deve ter pelo menos 8 caracteres, maiúsculas, minúsculas e caracteres especiais.');
                return;
            }
        }

        if (JSON.stringify(dados) === JSON.stringify(dadosOriginaisCliente)) {
            fecharModal();
            return;
        }

        const headers = { 'Content-Type': 'application/json' };
        try {
            const salvo = JSON.parse(sessionStorage.getItem('usuarioLogado') || 'null');
            if (salvo?.id) headers['X-Usuario-Id'] = String(salvo.id);
        } catch { /* sem sessão admin */ }

        mostrarLoading('Atualizando cliente...');
        try {
            const response = await fetch(`http://localhost:5205/api/conta/${clienteEmEdicaoId}`, {
                method: 'PUT',
                headers,
                body: JSON.stringify(dados)
            });

            if (!response.ok) {
                const erro = await obterMensagemErroEdicao(response);
                mostrarNotificacao(erro);
                return;
            }

            fecharModal();
            await carregarClientes();
            mostrarResultado('Cliente atualizado', 'Os dados foram atualizados com sucesso.', 'sucesso');
        } catch (error) {
            console.error('Erro ao atualizar cliente:', error);
            mostrarResultado('Não foi possível concluir', 'Não foi possível conectar à API.', 'erro');
        } finally {
            esconderLoading();
        }
    });
});

function abrirEdicaoCliente(id) {
    const cliente = clientesGerais.find(clienteAtual => clienteAtual.id === id);
    if (!cliente) return;

    clienteEmEdicaoId = id;
    const tipoNum = (cliente.tipoUsuario === 'ADM' || cliente.tipoUsuario === 1) ? 1 : 0;
    const generoNorm = cliente.genero === 'NaoInformado' ? 'Prefiro não informar' : (cliente.genero || 'Prefiro não informar');
    const dataNasc = String(cliente.dataNascimento || '2000-01-01').slice(0, 10);

    document.getElementById('editar-nome').value = capitalizarNomeEdicao(cliente.nome);
    document.getElementById('editar-sobrenome').value = capitalizarNomeEdicao(cliente.sobrenome);
    document.getElementById('editar-cpf').value = formatarCPFEdicao(cliente.cpf);
    document.getElementById('editar-email').value = cliente.email || '';
    document.getElementById('editar-tipo-telefone').value = cliente.tipoTelefone || 'Celular';
    document.getElementById('editar-telefone').value = formatarTelefoneEdicao(cliente.telefone || '');
    document.getElementById('editar-data-nascimento').value = dataNasc;
    document.getElementById('editar-senha').value = '';
    document.getElementById('editar-confirmar-senha').value = '';

    const selGenero = document.getElementById('editar-genero');
    if (selGenero) {
        if (![...selGenero.options].some(o => o.value === generoNorm)) {
            selGenero.add(new Option(generoNorm, generoNorm));
        }
        selGenero.value = generoNorm;
    }

    document.getElementById('editar-tipoUsuario').value = String(tipoNum);
    dadosOriginaisCliente = {
        nome: capitalizarNomeEdicao(cliente.nome),
        sobrenome: capitalizarNomeEdicao(cliente.sobrenome),
        cpf: String(cliente.cpf || '').replace(/\D/g, ''),
        email: String(cliente.email || '').trim().toLowerCase(),
        tipoTelefone: String(cliente.tipoTelefone || 'Celular').trim(),
        telefone: String(cliente.telefone || '').replace(/\D/g, ''),
        genero: generoNorm,
        dataNascimento: dataNasc,
        senha: '',
        confirmacaoSenha: '',
        tipoUsuario: tipoNum
    };
    document.getElementById('modal-editar-cliente').classList.remove('hidden');
}

function obterValorEdicao(id, removerEspacos = true) {
    const campo = document.getElementById(id);
    if (!campo || typeof campo.value !== 'string') return '';

    return removerEspacos ? campo.value.trim() : campo.value;
}

function atualizarMascaraCpfEdicao(event) {
    const cpf = event.target.value.replace(/\D/g, '').slice(0, 11);
    event.target.value = cpf
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

function atualizarMascaraTelefoneEdicao(event) {
    event.target.value = formatarTelefoneEdicao(event.target.value);
}

function formatarTelefoneEdicao(telefone) {
    const numeros = String(telefone).replace(/\D/g, '').slice(0, 11);
    return numeros.length > 10
        ? numeros.replace(/(\d{2})(\d{5})(\d{1,4})/, '($1) $2-$3')
        : numeros.replace(/(\d{2})(\d{4})(\d{1,4})/, '($1) $2-$3');
}

function formatarCPFEdicao(cpf) {
    const numeros = String(cpf || '').replace(/\D/g, '');
    return numeros.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

function validarCPFEdicao(cpfInput) {
    const cpf = cpfInput.replace(/\D/g, '');
    if (cpf.length !== 11 || /^([0-9])\1{10}$/.test(cpf)) return false;

    const calcularDigito = quantidade => {
        let soma = 0;
        for (let indice = 0; indice < quantidade; indice++) {
            soma += Number(cpf[indice]) * (quantidade + 1 - indice);
        }

        const resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    };

    return Number(cpf[9]) === calcularDigito(9) &&
        Number(cpf[10]) === calcularDigito(10);
}

function capitalizarNomeEdicao(nome) {
    return String(nome || '')
        .toLocaleLowerCase('pt-BR')
        .replace(/(^|[\s'-])\p{L}/gu, letra => letra.toLocaleUpperCase('pt-BR'));
}

async function obterMensagemErroEdicao(response) {
    const dados = await respostaJsonOuNulo(response);
    return dados?.erro || dados?.message || dados?.detail || dados?.title || 'Não foi possível atualizar o cliente.';
}

async function respostaJsonOuNulo(response) {
    try {
        return await response.json();
    } catch {
        return null;
    }
}
