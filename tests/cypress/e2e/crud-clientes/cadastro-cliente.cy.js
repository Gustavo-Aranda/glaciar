const apiUrl = Cypress.expose('apiUrl') || 'http://localhost:5205/api';

function preencherFormularioBase(opcoes = {}) {
  cy.get('#nome').type(opcoes.nome || 'Maria');
  cy.get('#sobrenome').type(opcoes.sobrenome || 'Silva');
  cy.get('#cpf').type(opcoes.cpf || '11111111111');
  cy.get('#data-nascimento').type(opcoes.dataNascimento || '1995-05-15');
  cy.get('#genero').select(opcoes.genero || 'Feminino');
  cy.get('#email').type(opcoes.email || Cypress.glaciar.gerarEmailUnico('cad.ui'));
  cy.get('#tipo-telefone').select(opcoes.tipoTelefone || 'Celular');
  cy.get('#telefone').type(opcoes.telefone || '11987654321');
  cy.get('#senha').type(opcoes.senha || 'Senha123!');
  cy.get('#confirmar-senha').type(opcoes.confirmarSenha ?? opcoes.senha ?? 'Senha123!');

  cy.get('#res-cep').type(opcoes.cep || '08780911');
  cy.get('#res-tipo-residencia').select(opcoes.tipoResidencia || 'Casa');
  cy.get('#res-tipo-logradouro').select(opcoes.tipoLogradouro || 'Avenida');
  cy.get('#res-logradouro').type(opcoes.logradouro || 'Vereador Narciso Yague Guimaraes');
  cy.get('#res-numero').type(opcoes.numero || '1001');
  cy.get('#res-bairro').type(opcoes.bairro || 'Centro Civico');
  cy.get('#res-cidade').type(opcoes.cidade || 'Mogi das Cruzes');
  cy.get('#res-estado').select(opcoes.estado || 'SP');
}

describe('Cadastrar Cliente (C)', () => {
  let clienteBaseExistente;
  let usuariosCriados = [];

  before(() => {
    cy.obterClienteAtivoReal().then((cliente) => {
      clienteBaseExistente = cliente;
    });
  });

  beforeEach(() => {
    cy.visit('cadastro.html');
  });

  afterEach(() => {
    usuariosCriados.reverse().forEach((id) => {
      cy.request({
        method: 'DELETE',
        url: `${apiUrl}/conta/${id}`,
        failOnStatusCode: false
      });
    });
    usuariosCriados = [];
  });

  it('exibe erro quando o CPF informado e invalido', () => {
    preencherFormularioBase({ cpf: '11111111111' });
    cy.get('#form-registrar-cliente').submit();

    cy.get('#mensagem-cadastro')
      .should('be.visible')
      .and('contain', 'Informe um CPF válido.');
  });

  it('valida senha forte (RNF0031) e confirmação de senha (RNF0032)', () => {
    preencherFormularioBase({
      cpf: Cypress.glaciar.gerarCpfValido(11),
      senha: 'Senha123!',
      confirmarSenha: 'OutraSenha123!'
    });
    cy.get('#form-registrar-cliente').submit();

    cy.get('#mensagem-cadastro')
      .should('be.visible')
      .and('contain', 'confirmação de senha não confere');

    cy.get('#senha').clear().type('senhafraca');
    cy.get('#confirmar-senha').clear().type('senhafraca');
    cy.get('#form-registrar-cliente').submit();

    cy.get('#mensagem-cadastro')
      .should('be.visible')
      .and('contain', 'pelo menos 8 caracteres');
  });

  it('cadastra um cliente real no PostgreSQL com dados pessoais e endereço obrigatório', () => {
    const cpfNovo = Cypress.glaciar.gerarCpfValido(10);
    const emailMin = Cypress.glaciar.gerarEmailUnico('maria.norm');
    const emailUpper = emailMin.toUpperCase();

    cy.intercept('POST', `${apiUrl}/conta/registrar`).as('registrarCliente');

    preencherFormularioBase({
      nome: 'maria',
      sobrenome: 'da silva',
      cpf: cpfNovo,
      email: emailUpper,
      senha: 'Senha123!'
    });
    cy.get('#form-registrar-cliente').submit();

    cy.wait('@registrarCliente').then((interception) => {
      if (interception.response?.body?.id) {
        usuariosCriados.push(interception.response.body.id);
      }
      expect(interception.request.body).to.deep.include({
        nome: 'Maria',
        sobrenome: 'Da Silva',
        cpf: cpfNovo,
        email: emailMin,
        tipoTelefone: 'Celular',
        telefone: '11987654321',
        genero: 'Feminino',
        dataNascimento: '1995-05-15',
        senha: 'Senha123!',
        confirmacaoSenha: 'Senha123!'
      });
      expect(interception.request.body.enderecoResidencial).to.include({
        cep: '08780911',
        tipoResidencia: 'Casa',
        tipoLogradouro: 'Avenida',
        ehEntrega: true,
        ehCobranca: true,
        pais: 'Brasil'
      });
      expect(interception.response.statusCode).to.eq(201);
      const novoId = interception.response.body.id;
      expect(novoId).to.be.a('number');

      cy.request('GET', `${apiUrl}/conta/${novoId}`).then((consulta) => {
        expect(consulta.status).to.eq(200);
        expect(consulta.body.email).to.eq(emailMin);
        expect(consulta.body.cpf).to.eq(cpfNovo);
        expect(consulta.body.genero).to.eq('Feminino');
        expect(consulta.body.ativo).to.be.true;
      });
    });

    cy.get('#mensagem-cadastro')
      .should('be.visible')
      .and('contain', 'Conta criada com sucesso.');
  });

  it('exibe erro ao tentar cadastrar sem preencher os dados obrigatorios', () => {
    cy.intercept('POST', `${apiUrl}/conta/registrar`).as('naoDeveCadastrar');

    cy.get('#form-registrar-cliente').submit();

    cy.get('#mensagem-cadastro')
      .should('be.visible')
      .and('contain', 'obrigatórios');
    cy.get('@naoDeveCadastrar.all').should('have.length', 0);
  });

  it('exibe erro real do backend ao cadastrar um CPF ja cadastrado', () => {
    cy.intercept('POST', `${apiUrl}/conta/registrar`).as('registrarCliente');

    preencherFormularioBase({
      nome: 'Joao',
      sobrenome: 'Souza',
      cpf: clienteBaseExistente.cpf,
      email: Cypress.glaciar.gerarEmailUnico('cpf.dup')
    });
    cy.get('#form-registrar-cliente').submit();

    cy.wait('@registrarCliente').its('response.statusCode').should('eq', 400);
    cy.get('#mensagem-cadastro')
      .should('be.visible')
      .and('contain', 'CPF já cadastrado');
  });

  it('exibe erro real do backend ao cadastrar um email ja cadastrado', () => {
    cy.intercept('POST', `${apiUrl}/conta/registrar`).as('registrarCliente');

    preencherFormularioBase({
      nome: 'Joao',
      sobrenome: 'Souza',
      cpf: Cypress.glaciar.gerarCpfValido(25),
      email: clienteBaseExistente.email
    });
    cy.get('#form-registrar-cliente').submit();

    cy.wait('@registrarCliente').its('response.statusCode').should('eq', 400);
    cy.get('#mensagem-cadastro')
      .should('be.visible')
      .and('contain', 'Email já cadastrado');
  });
});
