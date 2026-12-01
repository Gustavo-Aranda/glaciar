const apiUrl = Cypress.expose('apiUrl') || 'http://localhost:5205/api';

let usuarioId;
let usuarioCriadoId = null;
let registrosCriados = [];

function obterEnderecoBase() {
  const identificador = Date.now().toString().slice(-8);
  return {
    usuarioId,
    cep: identificador,
    tipoResidencia: 'Casa',
    tipoLogradouro: 'Rua',
    logradouro: 'Rua de Integracao',
    numero: identificador.slice(-4),
    complemento: '',
    bairro: 'Centro',
    cidade: 'Mogi das Cruzes',
    estado: 'SP',
    pais: 'Brasil',
    apelido: `QA ${identificador}`,
    padrao: true,
    ehEntrega: true,
    ehCobranca: true
  };
}

describe('CRUD de Endereços (C/A) - API', () => {
  before(() => {
    cy.criarClienteTesteReal({ nome: 'Endereco', sobrenome: 'ApiQA' }).then((cli) => {
      usuarioId = cli.id;
      usuarioCriadoId = cli.id;
    });
  });

  after(() => {
    if (usuarioCriadoId) {
      cy.limparUsuarioTesteReal(usuarioCriadoId);
    }
  });

  beforeEach(() => {
    registrosCriados = [];
  });

  afterEach(() => {
    registrosCriados.reverse().forEach(usuarioEnderecoId => {
      cy.request({
        method: 'DELETE',
        url: `${apiUrl}/enderecos/${usuarioEnderecoId}`,
        failOnStatusCode: false
      });
    });
    registrosCriados = [];
  });

  it('cadastra, consulta, altera e remove endereço adicional do cliente', () => {
    const dados = obterEnderecoBase();

    cy.request('POST', `${apiUrl}/enderecos`, dados).then(criacao => {
      expect(criacao.status).to.eq(201);
      expect(criacao.body).to.include({
        cep: dados.cep,
        tipoResidencia: 'Casa',
        tipoLogradouro: 'Rua',
        logradouro: dados.logradouro,
        numero: dados.numero,
        pais: 'Brasil'
      });

      return cy.request('GET', `${apiUrl}/enderecos/cliente/${usuarioId}`);
    }).then(listaInicial => {
      expect(listaInicial.status).to.eq(200);
      const vinculoCriado = listaInicial.body.find(endereco =>
        endereco.apelido === dados.apelido || endereco.Apelido === dados.apelido
      );
      expect(vinculoCriado, 'vínculo do endereço criado').to.exist;
      const enderecoUsuario = vinculoCriado;
      const usuarioEnderecoId = enderecoUsuario.id || enderecoUsuario.Id;
      const enderecoId = enderecoUsuario.enderecoId || enderecoUsuario.EnderecoId;
      registrosCriados.push(usuarioEnderecoId);

      return cy.request('PUT', `${apiUrl}/enderecos/${usuarioEnderecoId}`, {
        usuarioEnderecoId,
        apelido: 'QA Atualizado',
        padrao: true,
        ehEntrega: true,
        ehCobranca: true,
        cep: dados.cep,
        tipoResidencia: 'Apartamento',
        tipoLogradouro: 'Avenida',
        logradouro: 'Avenida de Integracao',
        numero: dados.numero,
        complemento: 'Sala 2',
        bairro: dados.bairro,
        cidade: dados.cidade,
        estado: dados.estado,
        pais: 'Brasil'
      }).then(atualizacao => {
        expect(atualizacao.status).to.eq(204);
        return cy.request('GET', `${apiUrl}/enderecos/${enderecoId}`);
      });
    }).then(consulta => {
      expect(consulta.status).to.eq(200);
      expect(consulta.body).to.include({
        tipoResidencia: 'Apartamento',
        tipoLogradouro: 'Avenida',
        logradouro: 'Avenida de Integracao',
        complemento: 'Sala 2'
      });

      return cy.request({
        method: 'DELETE',
        url: `${apiUrl}/enderecos/${registrosCriados[0]}`
      });
    }).then(remocao => {
      expect(remocao.status).to.eq(204);
    });
  });

  it('rejeita endereço com CEP inválido', () => {
    cy.request({
      method: 'POST',
      url: `${apiUrl}/enderecos`,
      failOnStatusCode: false,
      body: { ...obterEnderecoBase(), cep: '123' }
    }).then(resposta => {
      expect(resposta.status).to.eq(400);
      expect(resposta.body.erro).to.contain('CEP');
    });
  });

  it('impede remover o único endereço de entrega/cobrança do cliente (RN0021 / RN0022)', () => {
    cy.request('GET', `${apiUrl}/enderecos/cliente/${usuarioId}`).then(lista => {
      expect(lista.body).to.have.length(1);
      const unicoId = lista.body[0].id || lista.body[0].Id;

      cy.request({
        method: 'DELETE',
        url: `${apiUrl}/enderecos/${unicoId}`,
        failOnStatusCode: false
      }).then(res => {
        expect(res.status).to.eq(400);
        expect(res.body.erro).to.match(/entrega|cobrança/i);
      });
    });
  });
});
