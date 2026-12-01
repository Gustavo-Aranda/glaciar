document.addEventListener("DOMContentLoaded", () => {
    const formCadastro = document.getElementById("form-registrar-cliente");
    const campoCpf = document.getElementById("cpf");
    const campoTelefone = document.getElementById("telefone");

    if (!formCadastro) return;

    campoCpf?.addEventListener("input", aplicarMascaraCPF);
    campoTelefone?.addEventListener("input", aplicarMascaraTelefone);

    formCadastro.addEventListener("submit", async (event) => {
        event.preventDefault();

        const dadosCliente = {
            nome: capitalizarNome(obterValor("nome")),
            sobrenome: capitalizarNome(obterValor("sobrenome")),
            cpf: obterValor("cpf").replace(/\D/g, ""),
            email: obterValor("email").toLowerCase(),
            tipoTelefone: obterValor("tipo-telefone"),
            telefone: obterValor("telefone").replace(/\D/g, ""),
            genero: obterValor("genero"),
            dataNascimento: obterValor("data-nascimento"),
            senha: obterValor("senha", false),
            confirmacaoSenha: obterValor("confirmar-senha", false)
        };

        if (!dadosCliente.nome || !dadosCliente.sobrenome || !dadosCliente.email ||
            !dadosCliente.tipoTelefone || !dadosCliente.telefone || !dadosCliente.genero ||
            !dadosCliente.dataNascimento || !dadosCliente.senha || !dadosCliente.confirmacaoSenha) {
            mostrarMensagem("Preencha todos os campos obrigatórios.", "erro");
            return;
        }

        if (!validarCPF(dadosCliente.cpf)) {
            mostrarMensagem("Informe um CPF válido.", "erro");
            return;
        }

        if (dadosCliente.telefone.length < 10 || dadosCliente.telefone.length > 11) {
            mostrarMensagem("Informe um telefone válido com DDD.", "erro");
            return;
        }

        if (dadosCliente.tipoTelefone === "Celular" && dadosCliente.telefone.length !== 11) {
            mostrarMensagem("Telefone celular deve conter DDD e 9 dígitos.", "erro");
            return;
        }

        if (dadosCliente.tipoTelefone === "Fixo" && dadosCliente.telefone.length !== 10) {
            mostrarMensagem("Telefone fixo deve conter DDD e 8 dígitos.", "erro");
            return;
        }

        const erroSenha = validarSenha(dadosCliente.senha, dadosCliente.confirmacaoSenha);
        if (erroSenha) {
            mostrarMensagem(erroSenha, "erro");
            return;
        }

        definirEstadoEnvio(true);

        try {
            const resposta = await fetch("http://localhost:5205/api/conta/registrar", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(dadosCliente)
            });

            if (!resposta.ok) {
                mostrarMensagem(await obterMensagemErro(resposta), "erro");
                return;
            }

            formCadastro.reset();
            mostrarMensagem("Conta criada com sucesso. Redirecionando...", "sucesso");
            setTimeout(() => { window.location.href = "login.html"; }, 900);
        } catch (error) {
            console.error("Erro na comunicação com a API:", error);
            mostrarMensagem("Não foi possível conectar ao servidor. Tente novamente.", "erro");
        } finally {
            definirEstadoEnvio(false);
        }
    });
});

function validarSenha(senha, confirmacao) {
    if (senha !== confirmacao) {
        return "A confirmação de senha não confere com a senha informada.";
    }
    const forte = senha.length >= 8 &&
        /[A-Z]/.test(senha) &&
        /[a-z]/.test(senha) &&
        /[^A-Za-z0-9\s]/.test(senha);

    if (!forte) {
        return "A senha deve ter pelo menos 8 caracteres, incluindo letras maiúsculas, minúsculas e caracteres especiais.";
    }
    return null;
}

function obterValor(id, removerEspacos = true) {
    const elemento = document.getElementById(id);
    if (!elemento || typeof elemento.value !== "string") return "";

    return removerEspacos ? elemento.value.trim() : elemento.value;
}

function mostrarMensagem(texto, tipo) {
    const mensagem = document.getElementById("mensagem-cadastro");
    if (!mensagem) return;

    mensagem.textContent = texto;
    mensagem.className = `mensagem-cadastro ${tipo}`;
}

function definirEstadoEnvio(enviando) {
    const botao = document.getElementById("btn-cadastrar");
    const loading = document.getElementById("loading-cadastro");
    if (botao) {
        botao.disabled = enviando;
        botao.textContent = enviando ? "Criando conta..." : "Criar conta";
    }
    loading?.classList.toggle("hidden", !enviando);
}

async function obterMensagemErro(resposta) {
    const dados = await resposta.json().catch(() => null);

    return dados?.erro || dados?.message || dados?.detail || dados?.title ||
        "Não foi possível concluir o cadastro.";
}

function aplicarMascaraCPF(event) {
    const cpf = event.target.value.replace(/\D/g, "").slice(0, 11);
    event.target.value = cpf
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d)/, "$1.$2")
        .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

function aplicarMascaraTelefone(event) {
    const telefone = event.target.value.replace(/\D/g, "").slice(0, 11);
    event.target.value = telefone.length > 10
        ? telefone.replace(/(\d{2})(\d{5})(\d{1,4})/, "($1) $2-$3")
        : telefone.replace(/(\d{2})(\d{4})(\d{1,4})/, "($1) $2-$3");
}

function validarCPF(cpf) {
    if (cpf.length !== 11 || /^([0-9])\1{10}$/.test(cpf)) return false;

    const calcularDigito = (quantidade) => {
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

function capitalizarNome(nome) {
    return nome
        .toLocaleLowerCase("pt-BR")
        .replace(/(^|[\s'-])\p{L}/gu, (letra) => letra.toLocaleUpperCase("pt-BR"));
}
