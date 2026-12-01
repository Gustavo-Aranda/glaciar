const apiUrl = Cypress.expose('apiUrl') || 'http://localhost:5205/api';

function gerarCpfValido(deslocamento = 0) {
  const base = String(Date.now() + deslocamento).slice(-9).padStart(9, '0').split('').map(Number);
  const calcularDigito = quantidade => {
    const soma = base.slice(0, quantidade).reduce(
      (total, digito, indice) => total + digito * (quantidade + 1 - indice),
      0
    );
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };

  const primeiro = calcularDigito(9);
  base.push(primeiro);
  const segundo = calcularDigito(10);
  return `${base.join('')}${segundo}`;
}

function montarClienteValido(cpf, email, senha = 'Senha123!') {
  return {
    nome: 'Cliente',
    sobrenome: 'Integracao',
    cpf,
    email,
    tipoTelefone: 'Celular',
    telefone: '11987654321',
    genero: 'Feminino',
    dataNascimento: '1995-05-15',
    senha,
    confirmacaoSenha: senha,
    enderecoResidencial: {
      cep: '08780911',
      tipoResidencia: 'Casa',
      tipoLogradouro: 'Avenida',
      logradouro: 'Vereador Narciso Yague Guimarães',
      numero: '1001',
      complemento: 'Apto 12',
      bairro: 'Centro Cívico',
      cidade: 'Mogi das Cruzes',
      estado: 'SP',
      pais: 'Brasil',
      apelido: 'Residencial',
      padrao: true,
      ehEntrega: true,
      ehCobranca: true
    }
  };
}

describe('CRUD de Clientes (API)', () => {
  let registrosCriados = [];

  afterEach(() => {
    registrosCriados.reverse().forEach(usuarioId => {
      cy.request({
        method: 'DELETE',
        url: `${apiUrl}/conta/${usuarioId}`,
        failOnStatusCode: false
      });
    });
    registrosCriados = [];
  });

  it('cria, consulta, altera e remove um cliente', () => {
    const cpf = gerarCpfValido();
    const email = `qa.${Date.now()}@example.com`;
    const dados = montarClienteValido(cpf, email);

    cy.request('POST', `${apiUrl}/conta/registrar`, dados).then(criacao => {
      expect(criacao.status).to.eq(201);
      expect(criacao.body).to.include({ nome: 'Cliente', email, genero: 'Feminino', tipoTelefone: 'Celular' });
      expect(criacao.body).not.to.have.any.keys('senha', 'senhaHash');
      registrosCriados.push(criacao.body.id);

      return cy.request('GET', `${apiUrl}/conta/${criacao.body.id}`);
    }).then(consulta => {
      expect(consulta.status).to.eq(200);
      expect(consulta.body).to.include({ cpf, email, ativo: true });

      return cy.request('PUT', `${apiUrl}/conta/${consulta.body.id}/perfil`, {
        nome: 'Cliente Atualizado',
        sobrenome: 'Integracao',
        email,
        tipoTelefone: 'Celular',
        telefone: '11987654321',
        genero: 'Feminino',
        dataNascimento: '1995-05-15',
        senha: '',
        confirmacaoSenha: ''
      });
    }).then(atualizacao => {
      expect(atualizacao.status).to.eq(200);
      expect(atualizacao.body.nome).to.eq('Cliente Atualizado');

      return cy.request('GET', `${apiUrl}/conta`);
    }).then(lista => {
      expect(lista.status).to.eq(200);
      expect(lista.body.some(usuario => usuario.id === registrosCriados[0])).to.be.true;

      return cy.request({
        method: 'DELETE',
        url: `${apiUrl}/conta/${registrosCriados[0]}`
      });
    }).then(remocao => {
      expect(remocao.status).to.eq(204);
    });
  });

  it('rejeita cliente com CPF inválido', () => {
    cy.request({
      method: 'POST',
      url: `${apiUrl}/conta/registrar`,
      failOnStatusCode: false,
      body: montarClienteValido('11111111111', `cpf.invalido.${Date.now()}@example.com`)
    }).then(resposta => {
      expect(resposta.status).to.eq(400);
      expect(resposta.body.erro).to.contain('CPF');
    });
  });

  it('rejeita senha fraca (RNF0031) e confirmação divergente (RNF0032)', () => {
    const base = montarClienteValido(gerarCpfValido(2), `senha.${Date.now()}@example.com`, 'senhafraca');
    cy.request({
      method: 'POST',
      url: `${apiUrl}/conta/registrar`,
      failOnStatusCode: false,
      body: base
    }).then(resFraca => {
      expect(resFraca.status).to.eq(400);
      expect(resFraca.body.erro).to.match(/8 caracteres/i);

      return cy.request({
        method: 'POST',
        url: `${apiUrl}/conta/registrar`,
        failOnStatusCode: false,
        body: {
          ...montarClienteValido(gerarCpfValido(3), `conf.${Date.now()}@example.com`, 'Senha123!'),
          confirmacaoSenha: 'OutraSenha123!'
        }
      });
    }).then(resDiv => {
      expect(resDiv.status).to.eq(400);
      expect(resDiv.body.erro).to.match(/confirmação de senha/i);
    });
  });

  it('rejeita cliente com e-mail já cadastrado', () => {
    const cpf = gerarCpfValido(4);
    const email = `qa.email.${Date.now()}@example.com`;
    const dados = montarClienteValido(cpf, email);

    cy.request('POST', `${apiUrl}/conta/registrar`, dados).then(criacao => {
      expect(criacao.status).to.eq(201);
      registrosCriados.push(criacao.body.id);

      return cy.request({
        method: 'POST',
        url: `${apiUrl}/conta/registrar`,
        failOnStatusCode: false,
        body: { ...dados, cpf: gerarCpfValido(9) }
      });
    }).then(resposta => {
      expect(resposta.status).to.eq(400);
      expect(resposta.body.erro).to.contain('Email');
    });
  });

  it('inativa cliente preservando integridade referencial em vez de exclusão física (Inativação vs Exclusão)', () => {
    const cpf = gerarCpfValido(5);
    const email = `qa.inativacao.${Date.now()}@glaciar.com`;
    const senha = 'Senha123!';
    let usuarioIdCriado;

    cy.request('POST', `${apiUrl}/conta/registrar`, montarClienteValido(cpf, email, senha)).then(criacao => {
      expect(criacao.status).to.eq(201);
      usuarioIdCriado = criacao.body.id;
      registrosCriados.push(usuarioIdCriado);

      // Inativa a conta através do PATCH de status (RF0023)
      return cy.request('PATCH', `${apiUrl}/conta/${usuarioIdCriado}/status`, {
        ativo: false
      });
    }).then(respostaStatus => {
      expect(respostaStatus.status).to.eq(200);
      expect(respostaStatus.body.ativo).to.be.false;

      // O registro permanece consultável pelo ID com flag ativo: false (integridade preservada)
      return cy.request('GET', `${apiUrl}/conta/${usuarioIdCriado}`);
    }).then(consulta => {
      expect(consulta.status).to.eq(200);
      expect(consulta.body.ativo).to.be.false;
      expect(consulta.body.cpf).to.eq(cpf);

      // Tentativa de login com conta inativada deve ser recusada (401)
      return cy.request({
        method: 'POST',
        url: `${apiUrl}/conta/login`,
        failOnStatusCode: false,
        body: { email, senha }
      });
    }).then(loginInativado => {
      expect(loginInativado.status).to.eq(401);
      expect(loginInativado.body.erro).to.contain('inativada');
    });
  });
});
