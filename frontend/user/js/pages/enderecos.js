const ENDERECOS_API = 'http://localhost:5205/api/enderecos';
const ENDERECOS_CACHE_PREFIX = 'enderecosUsuario:';
let enderecos = [];
let enderecoEmEdicao = null;
let dadosOriginaisEndereco = null;
let enderecoParaRemoverId = null;

window.addEventListener('DOMContentLoaded', () => {
    const usuarioId = obterIdUsuarioAtual();
    if (!usuarioId) {
        window.location.href = 'login.html';
        return;
    }

    document.getElementById('btn-novo-endereco')?.addEventListener('click', () => abrirModalEndereco());
    document.getElementById('btn-fechar-modal')?.addEventListener('click', fecharModalEndereco);
    document.getElementById('btn-cancelar-endereco')?.addEventListener('click', fecharModalEndereco);
    document.getElementById('modal-endereco')?.addEventListener('click', event => {
        if (event.target.id === 'modal-endereco') fecharModalEndereco();
    });
    document.getElementById('form-endereco')?.addEventListener('submit', salvarEndereco);
    document.getElementById('endereco-cep')?.addEventListener('input', aplicarMascaraCep);
    document.getElementById('btn-cancelar-remocao')?.addEventListener('click', fecharModalRemocao);
    document.getElementById('btn-confirmar-remocao')?.addEventListener('click', confirmarRemocaoEndereco);
    document.getElementById('modal-remover-endereco')?.addEventListener('click', event => {
        if (event.target.id === 'modal-remover-endereco') fecharModalRemocao();
    });

    carregarEnderecos(usuarioId);
});

async function carregarEnderecos(usuarioId, ignorarCache = false) {
    const lista = document.getElementById('lista-enderecos');

    if (!ignorarCache) {
        const enderecosEmCache = obterEnderecosEmCache(usuarioId);
        if (enderecosEmCache) {
            enderecos = enderecosEmCache;
            renderizarEnderecos();
            return;
        }
    }

    lista.innerHTML = '<p class="addresses-feedback">Carregando endereços...</p>';

    try {
        const resposta = await fetch(`${ENDERECOS_API}/cliente/${usuarioId}`);
        if (!resposta.ok) throw new Error('Não foi possível carregar os endereços.');

        enderecos = await resposta.json();
        salvarEnderecosEmCache(usuarioId, enderecos);
        renderizarEnderecos();
    } catch (error) {
        console.error('Erro ao carregar endereços:', error);
        lista.innerHTML = '<p class="addresses-feedback">Não foi possível carregar seus endereços.</p>';
    }
}

function renderizarEnderecos() {
    const lista = document.getElementById('lista-enderecos');
    lista.innerHTML = '';

    if (!enderecos.length) {
        lista.innerHTML = `
            <div class="addresses-empty-state">
                <p>Você não tem endereços cadastrados.</p>
                <button type="button" class="addresses-empty-action">Clique aqui para cadastrar</button>
            </div>
        `;
        lista.querySelector('.addresses-empty-action').addEventListener('click', () => abrirModalEndereco());
        return;
    }

    enderecos.forEach(enderecoUsuario => {
        const endereco = enderecoUsuario.endereco || enderecoUsuario.Endereco || {};
        const ehPadrao = Boolean(enderecoUsuario.padrao ?? enderecoUsuario.Padrao);
        const ehEntrega = Boolean(enderecoUsuario.ehEntrega ?? enderecoUsuario.EhEntrega ?? true);
        const ehCobranca = Boolean(enderecoUsuario.ehCobranca ?? enderecoUsuario.EhCobranca ?? true);
        const badges = [
            ehPadrao ? '<span class="address-default-badge">Endereço padrão</span>' : '',
            ehEntrega ? '<span class="address-default-badge">Entrega</span>' : '',
            ehCobranca ? '<span class="address-default-badge">Cobrança</span>' : ''
        ].filter(Boolean).join(' ');

        const card = document.createElement('article');
        card.className = 'address-card';
        card.innerHTML = `
            <div class="address-card-header">
                <strong class="address-card-title">${escaparHtml(enderecoUsuario.apelido || enderecoUsuario.Apelido || 'Endereço')}</strong>
                <div>${badges}</div>
            </div>
            <div class="address-card-body">
                <p class="address-card-description">${formatarEndereco(endereco)}</p>
                <div class="address-card-actions">
                    <button type="button" class="address-edit-button" data-action="editar">Editar</button>
                    <button type="button" class="address-remove-button" data-action="remover">Remover</button>
                </div>
            </div>
        `;
        card.querySelector('[data-action="editar"]').addEventListener('click', () => abrirModalEndereco(enderecoUsuario));
        card.querySelector('[data-action="remover"]').addEventListener('click', () => abrirModalRemocao(enderecoUsuario));
        lista.appendChild(card);
    });
}

function abrirModalEndereco(enderecoUsuario = null) {
    enderecoEmEdicao = enderecoUsuario;
    const modal = document.getElementById('modal-endereco');
    const titulo = document.getElementById('titulo-modal-endereco');
    const formulario = document.getElementById('form-endereco');
    const endereco = enderecoUsuario?.endereco || enderecoUsuario?.Endereco || {};

    formulario.reset();
    document.getElementById('mensagem-endereco').textContent = '';
    titulo.textContent = enderecoUsuario ? 'Editar endereço' : 'Adicionar endereço';
    document.querySelector('.address-modal-kicker').textContent = enderecoUsuario ? 'Atualização' : 'Cadastro';

    preencherCampo('endereco-apelido', enderecoUsuario?.apelido || enderecoUsuario?.Apelido || '');
    preencherCampo('endereco-tipo-residencia', endereco.tipoResidencia || endereco.TipoResidencia || 'Casa');
    preencherCampo('endereco-padrao', enderecoUsuario?.padrao ?? enderecoUsuario?.Padrao ?? false, true);
    preencherCampo('endereco-entrega', enderecoUsuario?.ehEntrega ?? enderecoUsuario?.EhEntrega ?? true, true);
    preencherCampo('endereco-cobranca', enderecoUsuario?.ehCobranca ?? enderecoUsuario?.EhCobranca ?? true, true);
    preencherCampo('endereco-cep', formatarCep(endereco.cep || endereco.Cep || ''));
    preencherCampo('endereco-tipo-logradouro', endereco.tipoLogradouro || endereco.TipoLogradouro || 'Rua');
    preencherCampo('endereco-logradouro', endereco.logradouro || endereco.Logradouro || '');
    preencherCampo('endereco-numero', endereco.numero || endereco.Numero || '');
    preencherCampo('endereco-complemento', endereco.complemento || endereco.Complemento || '');
    preencherCampo('endereco-bairro', endereco.bairro || endereco.Bairro || '');
    preencherCampo('endereco-cidade', endereco.cidade || endereco.Cidade || '');
    preencherCampo('endereco-estado', endereco.estado || endereco.Estado || '');
    preencherCampo('endereco-pais', endereco.pais || endereco.Pais || 'Brasil');
    dadosOriginaisEndereco = enderecoUsuario ? obterDadosFormulario() : null;
    modal.classList.remove('hidden');
    document.getElementById('endereco-apelido').focus();
}

function fecharModalEndereco() {
    document.getElementById('modal-endereco')?.classList.add('hidden');
    enderecoEmEdicao = null;
    dadosOriginaisEndereco = null;
}

async function salvarEndereco(event) {
    event.preventDefault();
    const usuarioId = obterIdUsuarioAtual();
    const dados = obterDadosFormulario();
    const botao = document.getElementById('btn-salvar-endereco');

    if (!dados.apelido || !dados.cep || !dados.tipoResidencia || !dados.tipoLogradouro ||
        !dados.logradouro || !dados.numero || !dados.bairro || !dados.cidade || !dados.estado || !dados.pais) {
        mostrarMensagemEndereco('Preencha todos os campos obrigatórios.');
        return;
    }

    if (!dados.ehEntrega && !dados.ehCobranca) {
        mostrarMensagemEndereco('Marque o endereço para Entrega, Cobrança ou ambos.');
        return;
    }

    if (enderecoEmEdicao && JSON.stringify(dados) === JSON.stringify(dadosOriginaisEndereco)) {
        fecharModalEndereco();
        return;
    }

    botao.disabled = true;
    botao.textContent = 'Salvando...';

    try {
        const estaEditando = Boolean(enderecoEmEdicao);
        const id = enderecoEmEdicao?.id || enderecoEmEdicao?.Id;
        const url = estaEditando ? `${ENDERECOS_API}/${id}` : ENDERECOS_API;
        const corpo = estaEditando
            ? { usuarioEnderecoId: id, ...dados }
            : { usuarioId, ...dados };
        const resposta = await fetch(url, {
            method: estaEditando ? 'PUT' : 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Usuario-Id': String(usuarioId)
            },
            body: JSON.stringify(corpo)
        });

        if (!resposta.ok) {
            const erro = await resposta.json().catch(() => null);
            throw new Error(erro?.erro || 'Não foi possível salvar o endereço.');
        }

        fecharModalEndereco();
        await carregarEnderecos(usuarioId, true);
    } catch (error) {
        mostrarMensagemEndereco(error.message);
    } finally {
        botao.disabled = false;
        botao.textContent = 'Salvar endereço';
    }
}

function abrirModalRemocao(enderecoUsuario) {
    enderecoParaRemoverId = enderecoUsuario.id || enderecoUsuario.Id;
    const endereco = enderecoUsuario.endereco || enderecoUsuario.Endereco || {};
    const apelido = enderecoUsuario.apelido || enderecoUsuario.Apelido || 'Endereço';

    document.getElementById('nome-remover-endereco').textContent = apelido;
    document.getElementById('detalhes-remover-endereco').textContent = formatarEnderecoTexto(endereco);
    document.getElementById('modal-remover-endereco').classList.remove('hidden');
}

function fecharModalRemocao() {
    enderecoParaRemoverId = null;
    document.getElementById('modal-remover-endereco')?.classList.add('hidden');
}

async function confirmarRemocaoEndereco() {
    if (!enderecoParaRemoverId) return;

    const id = enderecoParaRemoverId;
    const usuarioId = obterIdUsuarioAtual();
    fecharModalRemocao();

    try {
        const resposta = await fetch(`${ENDERECOS_API}/${id}`, {
            method: 'DELETE',
            headers: { 'X-Usuario-Id': String(usuarioId) }
        });
        if (!resposta.ok) {
            const erro = await resposta.json().catch(() => null);
            throw new Error(erro?.erro || erro?.message || 'Não foi possível remover o endereço.');
        }
        await carregarEnderecos(usuarioId, true);
    } catch (error) {
        document.getElementById('lista-enderecos').insertAdjacentHTML('afterbegin', `<p class="addresses-feedback">${escaparHtml(error.message)}</p>`);
    }
}

function obterDadosFormulario() {
    return {
        apelido: valorCampo('endereco-apelido'),
        padrao: document.getElementById('endereco-padrao').checked,
        ehEntrega: document.getElementById('endereco-entrega').checked,
        ehCobranca: document.getElementById('endereco-cobranca').checked,
        cep: valorCampo('endereco-cep').replace(/\D/g, ''),
        tipoResidencia: valorCampo('endereco-tipo-residencia'),
        tipoLogradouro: valorCampo('endereco-tipo-logradouro'),
        logradouro: valorCampo('endereco-logradouro'),
        numero: valorCampo('endereco-numero'),
        complemento: valorCampo('endereco-complemento'),
        bairro: valorCampo('endereco-bairro'),
        cidade: valorCampo('endereco-cidade'),
        estado: document.getElementById('endereco-estado').value,
        pais: valorCampo('endereco-pais') || 'Brasil'
    };
}

function valorCampo(id) {
    return document.getElementById(id).value.trim();
}

function preencherCampo(id, valor, checkbox = false) {
    const campo = document.getElementById(id);
    if (checkbox) campo.checked = Boolean(valor);
    else campo.value = valor;
}

function aplicarMascaraCep(event) {
    event.target.value = formatarCep(event.target.value);
}

function formatarCep(cep) {
    const numeros = String(cep).replace(/\D/g, '').slice(0, 8);
    return numeros.length > 5 ? `${numeros.slice(0, 5)}-${numeros.slice(5)}` : numeros;
}

function formatarEndereco(endereco) {
    return escaparHtml(formatarEnderecoTexto(endereco));
}

function formatarEnderecoTexto(endereco) {
    const rua = `${endereco.logradouro || endereco.Logradouro || ''}, ${endereco.numero || endereco.Numero || ''}`;
    const complemento = endereco.complemento || endereco.Complemento;
    const localidade = `${endereco.bairro || endereco.Bairro || ''} - ${endereco.cidade || endereco.Cidade || ''}/${endereco.estado || endereco.Estado || ''}`;
    return `${rua}${complemento ? `, ${complemento}` : ''} | ${localidade} | CEP ${formatarCep(endereco.cep || endereco.Cep || '')}`;
}

function mostrarMensagemEndereco(mensagem) {
    document.getElementById('mensagem-endereco').textContent = mensagem;
}

function obterChaveCacheEnderecos(usuarioId) {
    return `${ENDERECOS_CACHE_PREFIX}${usuarioId}`;
}

function obterEnderecosEmCache(usuarioId) {
    try {
        const cache = sessionStorage.getItem(obterChaveCacheEnderecos(usuarioId));
        return cache === null ? null : JSON.parse(cache);
    } catch {
        sessionStorage.removeItem(obterChaveCacheEnderecos(usuarioId));
        return null;
    }
}

function salvarEnderecosEmCache(usuarioId, dados) {
    sessionStorage.setItem(obterChaveCacheEnderecos(usuarioId), JSON.stringify(dados));
}
