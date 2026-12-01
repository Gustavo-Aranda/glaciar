document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById('form-criar-cliente');
    const modal = document.getElementById('modal-criar-cliente');
    const btnOpen = document.getElementById('btn-novo-cliente');
    const btnClose = document.getElementById('btn-close-modal');
    const btnCancel = document.getElementById('btn-cancelar-modal');
    const campoCpf = document.getElementById('cpf');
    const campoTelefone = document.getElementById('telefone');
    const campoCep = document.getElementById('admin-cep');
    const selectTipoUsuario = document.getElementById('tipoUsuario');

    if (modal) {
        const sincronizarVisibilidadeEndereco = () => {
            const ehAdmin = selectTipoUsuario?.value === '1';
            document.getElementById('admin-bloco-endereco')?.classList.toggle('hidden', ehAdmin);
        };

        const openModal = () => {
            modal.classList.remove('hidden');
            sincronizarVisibilidadeEndereco();
        };
        const closeModal = () => modal.classList.add('hidden');

        if (btnOpen) btnOpen.addEventListener('click', openModal);
        if (btnClose) btnClose.addEventListener('click', closeModal);
        if (btnCancel) btnCancel.addEventListener('click', closeModal);
        if (campoCpf) campoCpf.addEventListener('input', atualizarMascaraCpf);
        if (campoTelefone) campoTelefone.addEventListener('input', atualizarMascaraTelefone);
        if (campoCep) campoCep.addEventListener('input', atualizarMascaraCep);
        if (selectTipoUsuario) selectTipoUsuario.addEventListener('change', sincronizarVisibilidadeEndereco);
        modal.addEventListener('click', (event) => {
            if (event.target === modal) {
                closeModal();
            }
        });

        if (form) {
            form.reset();
            form.addEventListener('submit', async (event) => {
                event.preventDefault();

                const nome = capitalizarNome(obterValorCampo('nome'));
                const sobrenome = capitalizarNome(obterValorCampo('sobrenome'));
                const cpf = obterValorCampo('cpf').replace(/\D/g, '');
                const email = obterValorCampo('email').toLowerCase();
                const tipoTelefone = obterValorCampo('tipo-telefone') || 'Celular';
                const telefone = obterValorCampo('telefone').replace(/\D/g, '');
                const genero = obterValorCampo('genero');
                const dataNascimento = obterValorCampo('data-nascimento');
                const senha = obterValorCampo('senha', false);
                const confirmacaoSenha = obterValorCampo('confirmar-senha', false);
                const tipoUsuario = Number.parseInt(obterValorCampo('tipoUsuario', false), 10);

                if (!nome || !sobrenome || !email || !telefone || !genero || !dataNascimento || !senha || !confirmacaoSenha) {
                    mostrarNotificacao('Preencha todos os campos obrigatórios.');
                    return;
                }

                if (telefone.length < 10 || telefone.length > 11) {
                    mostrarNotificacao('Informe um telefone válido com DDD.');
                    return;
                }

                if (!validarCPF(cpf)) {
                    mostrarNotificacao('Informe um CPF válido com 11 dígitos.');
                    return;
                }

                if (![0, 1].includes(tipoUsuario)) {
                    mostrarNotificacao('Selecione um tipo de conta válido.');
                    return;
                }

                if (senha !== confirmacaoSenha) {
                    mostrarNotificacao('A confirmação de senha não confere com a senha informada.');
                    return;
                }

                const senhaForte = senha.length >= 8 &&
                    /[A-Z]/.test(senha) &&
                    /[a-z]/.test(senha) &&
                    /[^A-Za-z0-9\s]/.test(senha);

                if (!senhaForte) {
                    mostrarNotificacao('A senha deve ter pelo menos 8 caracteres, maiúsculas, minúsculas e caracteres especiais.');
                    return;
                }

                let enderecoResidencial = null;
                if (tipoUsuario === 0) {
                    enderecoResidencial = {
                        apelido: 'Residencial',
                        padrao: true,
                        ehEntrega: true,
                        ehCobranca: true,
                        cep: obterValorCampo('admin-cep').replace(/\D/g, ''),
                        tipoResidencia: obterValorCampo('admin-tipo-residencia'),
                        tipoLogradouro: obterValorCampo('admin-tipo-logradouro'),
                        logradouro: obterValorCampo('admin-logradouro'),
                        numero: obterValorCampo('admin-numero'),
                        complemento: obterValorCampo('admin-complemento'),
                        bairro: obterValorCampo('admin-bairro'),
                        cidade: obterValorCampo('admin-cidade'),
                        estado: obterValorCampo('admin-estado'),
                        pais: obterValorCampo('admin-pais') || 'Brasil'
                    };

                    if (enderecoResidencial.cep.length !== 8 || !enderecoResidencial.tipoResidencia ||
                        !enderecoResidencial.tipoLogradouro || !enderecoResidencial.logradouro ||
                        !enderecoResidencial.numero || !enderecoResidencial.bairro ||
                        !enderecoResidencial.cidade || !enderecoResidencial.estado || !enderecoResidencial.pais) {
                        mostrarNotificacao('Preencha todos os dados obrigatórios do endereço residencial.');
                        return;
                    }
                }

                const dadosAdmin = {
                    nome,
                    sobrenome,
                    cpf,
                    email,
                    tipoTelefone,
                    telefone,
                    genero,
                    dataNascimento,
                    senha,
                    confirmacaoSenha,
                    tipoUsuario,
                    enderecoResidencial
                };

                const adminLogado = obterIdAdminLogado();
                const headers = { "Content-Type": "application/json" };
                if (adminLogado) headers["X-Usuario-Id"] = String(adminLogado);

                mostrarLoading('Criando cliente...');
                try {
                    const resposta = await fetch("http://localhost:5205/api/conta/admin/registrar", {
                        method: "POST",
                        headers,
                        body: JSON.stringify(dadosAdmin)
                    });

                    if (resposta.ok) {
                        form.reset();
                        sincronizarVisibilidadeEndereco();
                        closeModal();
                        mostrarResultado('Conta criada', 'O cliente foi cadastrado com sucesso.', 'sucesso');
                        if (typeof carregarClientes === 'function') carregarClientes();
                        return;
                    }

                    const erro = await obterMensagemErro(resposta);
                    mostrarNotificacao(erro);

                } catch (error) {
                    console.error("Erro no fetch:", error);
                    mostrarResultado('Não foi possível concluir', 'Não foi possível conectar à API.', 'erro');
                } finally {
                    esconderLoading();
                }
            });
        }
    }
});

function obterIdAdminLogado() {
    try {
        const salvo = JSON.parse(sessionStorage.getItem('usuarioLogado') || 'null');
        return salvo?.id || null;
    } catch {
        return null;
    }
}

async function obterMensagemErro(resposta) {
    const dados = await resposta.json().catch(() => null);

    return dados?.erro || dados?.message || dados?.detail || dados?.title ||
        'Não foi possível criar a conta.';
}

function obterValorCampo(id, removerEspacos = true) {
    const campo = document.getElementById(id);
    if (!campo || typeof campo.value !== 'string') return '';

    return removerEspacos ? campo.value.trim() : campo.value;
}

function capitalizarNome(nome) {
    return nome.toLocaleLowerCase('pt-BR').replace(/(^|[\s'-])\p{L}/gu, letra => letra.toLocaleUpperCase('pt-BR'));
}

function atualizarMascaraCpf(event) {
    const cpf = event.target.value.replace(/\D/g, '').slice(0, 11);
    event.target.value = cpf
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

function atualizarMascaraCep(event) {
    const cep = event.target.value.replace(/\D/g, '').slice(0, 8);
    event.target.value = cep.length > 5 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep;
}

function atualizarMascaraTelefone(event) {
    const numeros = event.target.value.replace(/\D/g, '').slice(0, 11);
    event.target.value = numeros.length > 10
        ? numeros.replace(/(\d{2})(\d{5})(\d{1,4})/, '($1) $2-$3')
        : numeros.replace(/(\d{2})(\d{4})(\d{1,4})/, '($1) $2-$3');
}

function validarCPF(cpfInput) {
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
