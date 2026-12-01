-- =========================================================================================
-- GLACIAR E-COMMERCE (ARTIGOS OUTDOOR & MONTANHISMO)
-- Script Idempotente de Implantação de Domínios e Carga Inicial (RNF0013)
-- Banco alvo: PostgreSQL / Supabase
-- Senha padrão das contas seed (Admin e Cliente): Senha123!
-- =========================================================================================

BEGIN;

-- 1. CATEGORIAS DE PRODUTOS (DOMÍNIO DO CATÁLOGO)
INSERT INTO "Categorias" ("Id", "Nome") VALUES
    (1, 'Masculino'),
    (2, 'Feminino'),
    (3, 'Calçados'),
    (4, 'Equipamentos')
ON CONFLICT ("Id") DO NOTHING;

-- 2. PRODUTOS DO CATÁLOGO OUTDOOR (IDs 1..13 alinhados ao mapeamento de imagens do Frontend)
INSERT INTO "Produtos" ("Id", "Nome", "Descricao", "Tipo", "Preco", "CreatedAt", "UpdatedAt", "Visivel") VALUES
    (1,  'Jaqueta Térmica Glaciar Apex',          'Jaqueta impermeável com isolamento térmico de alta performance para frio extremo.',                                          'Vestuario',   349.90, NOW(), NOW(), TRUE),
    (2,  'A Nova Jaqueta Alpine Pro',             'Fleece técnico e durável para aquecimento extremo nas montanhas.',                                                           'Vestuario',   890.00, NOW(), NOW(), TRUE),
    (3,  'Botas de Alta Montanha Trekking XT',    'Calçado impermeável com solado Vibram para terrenos acidentados.',                                                           'Calcado',    1250.00, NOW(), NOW(), TRUE),
    (4,  'Jaqueta Impermeável StormBreaker GTX',  'Hardshell impermeável e respirável de 3 camadas com costuras 100% seladas para tempestades alpinas.',                        'Vestuario',  1490.00, NOW(), NOW(), TRUE),
    (5,  'Calça Técnica Ridge Cargo Ripstop',     'Calça de trekking em tecido Ripstop de alta resistência à abrasão com joelhos articulados e acabamento DWR.',                'Vestuario',   650.00, NOW(), NOW(), TRUE),
    (6,  'Calça Ascent XT Feminina',              'Calça de escalada e trekking resistente com elasticidade em 4 direções e cós anatômico de alto conforto.',                   'Vestuario',   620.00, NOW(), NOW(), TRUE),
    (7,  'Jaqueta Térmica Aurora Down Hoody',     'Isolamento em pluma 800-fill ultracompacta com tratamento hidrofóbico para expedições em clima glacial.',                    'Vestuario',  1190.00, NOW(), NOW(), TRUE),
    (8,  'Top Segunda Pele Merino Warm',          'Base layer em lã merino termorreguladora com controle natural de odores e costuras planas antiatrito.',                      'Vestuario',   390.00, NOW(), NOW(), TRUE),
    (9,  'Tênis Fast Hiking TrailBlaze Pro',      'Tênis de aproximação e hiking veloz com entressola de dupla densidade e biqueira reforçada em TPU.',                         'Calcado',     890.00, NOW(), NOW(), TRUE),
    (10, 'Bota Alpinismo Glaciar Summit GTX',     'Bota rígida compatível com crampons semiautomáticos e isolamento térmico Primaloft para travessias em neve.',               'Calcado',    1890.00, NOW(), NOW(), TRUE),
    (11, 'Mochila de Ataque Covert Alpine 45L',   'Mochila técnica ultraleve em Nylon Cordura com suporte para piolet, bastões e sistema de hidratação.',                       'Equipamento', 980.00, NOW(), NOW(), TRUE),
    (12, 'Barraca Expedição K2 4 Estações',       'Barraca geodésica para ventos extremos e neve, com varetas em alumínio DAC Featherlite e coluna d''água de 5000mm.',         'Equipamento',2450.00, NOW(), NOW(), TRUE),
    (13, 'Saco de Dormir SubZero -15°C Pro',      'Saco de dormir tipo sarcófago com colar térmico, isolamento em pluma hidrofóbica e tecido ripstop DWR.',                     'Equipamento',1320.00, NOW(), NOW(), TRUE)
ON CONFLICT ("Id") DO NOTHING;

-- 3. VÍNCULO PRODUTO × CATEGORIA
INSERT INTO "CategoriasProdutos" ("Id", "CategoriaId", "ProdutoId") VALUES
    (1,  1, 1),
    (2,  1, 2),
    (3,  3, 3),
    (4,  1, 4),
    (5,  1, 5),
    (6,  2, 6),
    (7,  2, 7),
    (8,  2, 8),
    (9,  3, 9),
    (10, 3, 10),
    (11, 4, 11),
    (12, 4, 12),
    (13, 4, 13)
ON CONFLICT ("Id") DO NOTHING;

-- 4. ESTOQUES / SKUs INICIAIS POR PRODUTO (TAMANHO × COR)
INSERT INTO "Estoques" ("Id", "ProdutoId", "SKU", "Tamanho", "Cor", "Quantidade", "CreatedAt", "UpdatedAt") VALUES
    (1,  1,  'GLC-APEX-PT-M',       'M',       'Preto',         15, NOW(), NOW()),
    (2,  1,  'GLC-APEX-PT-G',       'G',       'Preto',         12, NOW(), NOW()),
    (3,  2,  'GLC-ALPINE-AZ-M',     'M',       'Azul Marinho',  10, NOW(), NOW()),
    (4,  2,  'GLC-ALPINE-PT-G',     'G',       'Preto',         12, NOW(), NOW()),
    (5,  3,  'GLC-TREKXT-PT-40',    '40',      'Preto',         10, NOW(), NOW()),
    (6,  3,  'GLC-TREKXT-CL-41',    '41',      'Cinza/Laranja',  8, NOW(), NOW()),
    (7,  4,  'GLC-STORM-LR-M',      'M',       'Laranja',       10, NOW(), NOW()),
    (8,  4,  'GLC-STORM-PT-G',      'G',       'Preto',         10, NOW(), NOW()),
    (9,  5,  'GLC-RIDGE-VD-M',      'M',       'Verde',         14, NOW(), NOW()),
    (10, 5,  'GLC-RIDGE-PT-G',      'G',       'Preto',         10, NOW(), NOW()),
    (11, 6,  'GLC-ASCENT-BF-P',     'P',       'Berry Fig',     12, NOW(), NOW()),
    (12, 6,  'GLC-ASCENT-PT-M',     'M',       'Preto',         14, NOW(), NOW()),
    (13, 7,  'GLC-AURORA-BD-P',     'P',       'Bordo',          9, NOW(), NOW()),
    (14, 7,  'GLC-AURORA-AZ-M',     'M',       'Azul',          10, NOW(), NOW()),
    (15, 8,  'GLC-MERINO-PT-P',     'P',       'Preto',         14, NOW(), NOW()),
    (16, 8,  'GLC-MERINO-CZ-M',     'M',       'Cinza',         11, NOW(), NOW()),
    (17, 9,  'GLC-TRAIL-VD-40',     '40',      'Verde',         10, NOW(), NOW()),
    (18, 9,  'GLC-TRAIL-PT-41',     '41',      'Preto',          9, NOW(), NOW()),
    (19, 10, 'GLC-SUMMIT-AM-40',    '40',      'Amarelo',        8, NOW(), NOW()),
    (20, 10, 'GLC-SUMMIT-PT-41',    '41',      'Preto',          8, NOW(), NOW()),
    (21, 11, 'GLC-COVERT-PT-45L',   '45L',     'Preto',         12, NOW(), NOW()),
    (22, 11, 'GLC-COVERT-LR-45L',   '45L',     'Laranja',        9, NOW(), NOW()),
    (23, 12, 'GLC-K2TENT-LR-2P',    '2P',      'Laranja',        6, NOW(), NOW()),
    (24, 12, 'GLC-K2TENT-AM-3P',    '3P',      'Amarelo',        5, NOW(), NOW()),
    (25, 13, 'GLC-SUBZERO-AZ-REG',  'Regular', 'Azul Marinho',   9, NOW(), NOW()),
    (26, 13, 'GLC-SUBZERO-CZ-LNG',  'Longo',   'Cinza',          7, NOW(), NOW())
ON CONFLICT ("Id") DO NOTHING;

-- 5. USUÁRIOS BASE (ID 1 = Administrador | ID 2 = Cliente Padrão | Senha = Senha123!)
INSERT INTO "Usuarios" (
    "Id", "Nome", "Sobrenome", "Cpf", "Email", "TipoTelefone", "Telefone",
    "Genero", "DataNascimento", "SenhaHash", "TipoUsuario", "Ativo", "DataCadastro"
) VALUES
    (
        1, 'Admin', 'Glaciar', '52998224725', 'admin@glaciar.com', 'Celular', '11999990001',
        'Outro', '1990-01-15',
        '0102030405060708090A0B0C0D0E0F10;600000;ECCBBD04893AF0F2CD66329CCE624EFA4857B732B32EC8CF33040A781D5CF5CC',
        'ADM', TRUE, NOW()
    ),
    (
        2, 'Cliente', 'Glaciar', '39053344705', 'cliente@glaciar.com', 'Celular', '11999990002',
        'Feminino', '1995-06-20',
        '0102030405060708090A0B0C0D0E0F10;600000;ECCBBD04893AF0F2CD66329CCE624EFA4857B732B32EC8CF33040A781D5CF5CC',
        'CLI', TRUE, NOW()
    )
ON CONFLICT ("Id") DO NOTHING;

-- 6. ENDEREÇO RESIDENCIAL / ENTREGA / COBRANÇA INICIAL DO CLIENTE BASE (RN0021, RN0022, RN0023)
INSERT INTO "Enderecos" (
    "Id", "Cep", "TipoResidencia", "TipoLogradouro", "Logradouro",
    "Numero", "Complemento", "Bairro", "Cidade", "Estado", "Pais"
) VALUES
    (1, '08780911', 'Casa', 'Avenida', 'Vereador Narciso Yague Guimarães', '1001', 'Bloco A', 'Centro Cívico', 'Mogi das Cruzes', 'SP', 'Brasil')
ON CONFLICT ("Id") DO NOTHING;

INSERT INTO "UsuariosEnderecos" (
    "Id", "UsuarioId", "EnderecoId", "Apelido", "Padrao", "EhEntrega", "EhCobranca", "Ativo"
) VALUES
    (1, 2, 1, 'Residencial', TRUE, TRUE, TRUE, TRUE)
ON CONFLICT ("Id") DO NOTHING;

-- 7. CUPONS PROMOCIONAIS DE DOMÍNIO
INSERT INTO "Cupons" ("Id", "Codigo", "ValorDesconto", "DataValidade", "Ativo", "QuantidadeMaximaUso", "CategoriaCupom", "UsuarioId") VALUES
    (1, 'PROMO10',    10.00, NOW() + INTERVAL '2 years', TRUE, 9999, 'Promocional', NULL),
    (2, 'GLACIAR50',  50.00, NOW() + INTERVAL '2 years', TRUE, 9999, 'Promocional', NULL),
    (3, 'EXPEDICAO100', 100.00, NOW() + INTERVAL '2 years', TRUE, 9999, 'Promocional', NULL)
ON CONFLICT ("Id") DO NOTHING;

-- 8. SINCRONIZAÇÃO DAS SEQUENCES DO POSTGRESQL
SELECT setval(pg_get_serial_sequence('"Categorias"',         'Id'), GREATEST((SELECT COALESCE(MAX("Id"), 1) FROM "Categorias"), 1));
SELECT setval(pg_get_serial_sequence('"Produtos"',           'Id'), GREATEST((SELECT COALESCE(MAX("Id"), 1) FROM "Produtos"), 1));
SELECT setval(pg_get_serial_sequence('"CategoriasProdutos"', 'Id'), GREATEST((SELECT COALESCE(MAX("Id"), 1) FROM "CategoriasProdutos"), 1));
SELECT setval(pg_get_serial_sequence('"Estoques"',           'Id'), GREATEST((SELECT COALESCE(MAX("Id"), 1) FROM "Estoques"), 1));
SELECT setval(pg_get_serial_sequence('"Usuarios"',           'Id'), GREATEST((SELECT COALESCE(MAX("Id"), 1) FROM "Usuarios"), 1));
SELECT setval(pg_get_serial_sequence('"Enderecos"',          'Id'), GREATEST((SELECT COALESCE(MAX("Id"), 1) FROM "Enderecos"), 1));
SELECT setval(pg_get_serial_sequence('"UsuariosEnderecos"',  'Id'), GREATEST((SELECT COALESCE(MAX("Id"), 1) FROM "UsuariosEnderecos"), 1));
SELECT setval(pg_get_serial_sequence('"Cupons"',             'Id'), GREATEST((SELECT COALESCE(MAX("Id"), 1) FROM "Cupons"), 1));

COMMIT;
