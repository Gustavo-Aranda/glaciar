const UFS_BRASIL = [
    'AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG',
    'PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'
];

document.addEventListener("DOMContentLoaded", () => {
    const formCadastro = document.getElementById("form-registrar-cliente");
    const campoCpf = document.getElementById("cpf");
    const campoTelefone = document.getElementById("telefone");
    const chkEntrega = document.getElementById("usar-como-entrega");
    const chkCobranca = document.getElementById("usar-como-cobranca");

    if (!formCadastro) return;

    renderizarCamposEndereco("bloco-endereco-residencial", "res");
    renderizarCamposEndereco("bloco-endereco-entrega", "ent");
    renderizarCamposEndereco("bloco-endereco-cobranca", "cob");

    campoCpf?.addEventListener("input", aplicarMascaraCPF);
    campoTelefone?.addEventListener("input", aplicarMascaraTelefone);

    chkEntrega?.addEventListener("change", () => {
        document.getElementById("secao-endereco-entrega")?.classList.toggle("hidden", chkEntrega.checked);
    });
    chkCobranca?.addEventListener("change", () => {
        document.getElementById("secao-endereco-cobranca")?.classList.toggle("hidden", chkCobranca.checked);
    });

    formCadastro.addEventListener("submit", async (event) => {
        event.preventDefault();

        const usarComoEntrega = Boolean(chkEntrega?.checked);
        const usarComoCobranca = Boolean(chkCobranca?.checked);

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
            confirmacaoSenha: obterValor("confirmar-senha", false),
            enderecoResidencial: coletarBlocoEndereco("res", "Residencial", true, usarComoEntrega, usarComoCobranca),
            enderecoEntrega: usarComoEntrega ? null : coletarBlocoEndereco("ent", "Entrega", false, true, false),
            enderecoCobranca: usarComoCobranca ? null : coletarBlocoEndereco("cob", "Cobrança", false, false, true)
        };

        if (!dadosCliente.nome || !dadosCliente.sobrenome || !dadosCliente.email ||
            !dadosCliente.tipoTelefone || !dadosCliente.telefone || !dadosCliente.genero ||
            !dadosCliente.dataNascimento || !dadosCliente.senha || !dadosCliente.confirmacaoSenha) {
            mostrarMensagem("Preencha todos os campos pessoais obrigatórios.", "erro");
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

        const erroEndResidencial = validarBlocoEndereco(dadosCliente.enderecoResidencial, "endereço residencial");
        if (erroEndResidencial) {
            mostrarMensagem(erroEndResidencial, "erro");
            return;
        }

        if (!usarComoEntrega) {
            const erroEntrega = validarBlocoEndereco(dadosCliente.enderecoEntrega, "endereço de entrega");
            if (erroEntrega) {
                mostrarMensagem(erroEntrega, "erro");
                return;
            }
        }

        if (!usarComoCobranca) {
            const erroCobranca = validarBlocoEndereco(dadosCliente.enderecoCobranca, "endereço de cobrança");
            if (erroCobranca) {
                mostrarMensagem(erroCobranca, "erro");
                return;
            }
        }

        // Se o endereço residencial não acumular entrega nem cobrança (ambos desmarcados), mantém EhCobranca/EhEntrega coerentes:
        if (!usarComoEntrega && !usarComoCobranca) {
            dadosCliente.enderecoResidencial.ehCobranca = true;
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

function renderizarCamposEndereco(containerId, prefixo) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const opcoesUf = UFS_BRASIL.map(uf => `<option value="${uf}">${uf}</option>`).join("");
    container.innerHTML = `
        <div class="cadastro-row">
            <div class="input-group">
                <label for="${prefixo}-cep">CEP *</label>
                <input type="text" id="${prefixo}-cep" inputmode="numeric" maxlength="9" placeholder="00000-000">
            </div>
            <div class="input-group">
                <label for="${prefixo}-tipo-residencia">Tipo de Residência *</label>
                <select id="${prefixo}-tipo-residencia">
                    <option value="Casa" selected>Casa</option>
                    <option value="Apartamento">Apartamento</option>
                    <option value="Condomínio">Condomínio</option>
                    <option value="Comercial">Comercial</option>
                </select>
            </div>
        </div>
        <div class="cadastro-row">
            <div class="input-group">
                <label for="${prefixo}-tipo-logradouro">Tipo de Logradouro *</label>
                <select id="${prefixo}-tipo-logradouro">
                    <option value="Rua" selected>Rua</option>
                    <option value="Avenida">Avenida</option>
                    <option value="Alameda">Alameda</option>
                    <option value="Travessa">Travessa</option>
                    <option value="Estrada">Estrada</option>
                </select>
            </div>
            <div class="input-group">
                <label for="${prefixo}-logradouro">Logradouro *</label>
                <input type="text" id="${prefixo}-logradouro" maxlength="100">
            </div>
        </div>
        <div class="cadastro-row">
            <div class="input-group">
                <label for="${prefixo}-numero">Número *</label>
                <input type="text" id="${prefixo}-numero" maxlength="10">
            </div>
            <div class="input-group">
                <label for="${prefixo}-complemento">Complemento / Observações</label>
                <input type="text" id="${prefixo}-complemento" maxlength="100">
            </div>
        </div>
        <div class="cadastro-row">
            <div class="input-group">
                <label for="${prefixo}-bairro">Bairro *</label>
                <input type="text" id="${prefixo}-bairro" maxlength="100">
            </div>
            <div class="input-group">
                <label for="${prefixo}-cidade">Cidade *</label>
                <input type="text" id="${prefixo}-cidade" maxlength="100">
            </div>
        </div>
        <div class="cadastro-row">
            <div class="input-group">
                <label for="${prefixo}-estado">Estado *</label>
                <select id="${prefixo}-estado">
                    <option value="">Selecione...</option>
                    ${opcoesUf}
                </select>
            </div>
            <div class="input-group">
                <label for="${prefixo}-pais">País *</label>
                <input type="text" id="${prefixo}-pais" maxlength="60" value="Brasil">
            </div>
        </div>
    `;

    document.getElementById(`${prefixo}-cep`)?.addEventListener("input", aplicarMascaraCEP);
}

function coletarBlocoEndereco(prefixo, apelido, padrao, ehEntrega, ehCobranca) {
    return {
        apelido,
        padrao,
        ehEntrega,
        ehCobranca,
        cep: obterValor(`${prefixo}-cep`).replace(/\D/g, ""),
        tipoResidencia: obterValor(`${prefixo}-tipo-residencia`),
        tipoLogradouro: obterValor(`${prefixo}-tipo-logradouro`),
        logradouro: obterValor(`${prefixo}-logradouro`),
        numero: obterValor(`${prefixo}-numero`),
        complemento: obterValor(`${prefixo}-complemento`),
        bairro: obterValor(`${prefixo}-bairro`),
        cidade: obterValor(`${prefixo}-cidade`),
        estado: obterValor(`${prefixo}-estado`),
        pais: obterValor(`${prefixo}-pais`)
    };
}

function validarBlocoEndereco(end, rotulo) {
    if (!end || end.cep.length !== 8) return `Informe um CEP válido (8 dígitos) no ${rotulo}.`;
    if (!end.tipoResidencia || !end.tipoLogradouro || !end.logradouro || !end.numero || !end.bairro || !end.cidade || !end.estado || !end.pais) {
        return `Preencha todos os campos obrigatórios do ${rotulo}.`;
    }
    return null;
}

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

function aplicarMascaraCEP(event) {
    const cep = event.target.value.replace(/\D/g, "").slice(0, 8);
    event.target.value = cep.length > 5 ? `${cep.slice(0, 5)}-${cep.slice(5)}` : cep;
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
