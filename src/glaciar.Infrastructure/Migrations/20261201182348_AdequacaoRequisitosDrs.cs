using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace glaciar.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AdequacaoRequisitosDrs : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "EhCobranca",
                table: "UsuariosEnderecos",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<bool>(
                name: "EhEntrega",
                table: "UsuariosEnderecos",
                type: "boolean",
                nullable: false,
                defaultValue: true);

            migrationBuilder.AddColumn<DateOnly>(
                name: "DataNascimento",
                table: "Usuarios",
                type: "date",
                nullable: false,
                defaultValue: new DateOnly(2000, 1, 1));

            migrationBuilder.AddColumn<string>(
                name: "Genero",
                table: "Usuarios",
                type: "character varying(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "NaoInformado");

            migrationBuilder.AddColumn<string>(
                name: "TipoTelefone",
                table: "Usuarios",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Celular");

            migrationBuilder.AddColumn<string>(
                name: "Pais",
                table: "Enderecos",
                type: "character varying(60)",
                maxLength: 60,
                nullable: false,
                defaultValue: "Brasil");

            migrationBuilder.AddColumn<string>(
                name: "TipoLogradouro",
                table: "Enderecos",
                type: "character varying(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "Rua");

            migrationBuilder.AddColumn<string>(
                name: "TipoResidencia",
                table: "Enderecos",
                type: "character varying(30)",
                maxLength: 30,
                nullable: false,
                defaultValue: "Casa");

            migrationBuilder.AddColumn<string>(
                name: "NomeImpresso",
                table: "Cartoes",
                type: "character varying(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "TITULAR CARTAO");

            migrationBuilder.CreateTable(
                name: "LogsTransacoes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    DataHora = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UsuarioId = table.Column<int>(type: "integer", nullable: true),
                    Entidade = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    ChavePrimaria = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                    Operacao = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    DadosAlterados = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LogsTransacoes", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_LogsTransacoes_DataHora",
                table: "LogsTransacoes",
                column: "DataHora");

            migrationBuilder.CreateIndex(
                name: "IX_LogsTransacoes_UsuarioId",
                table: "LogsTransacoes",
                column: "UsuarioId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "LogsTransacoes");

            migrationBuilder.DropColumn(
                name: "EhCobranca",
                table: "UsuariosEnderecos");

            migrationBuilder.DropColumn(
                name: "EhEntrega",
                table: "UsuariosEnderecos");

            migrationBuilder.DropColumn(
                name: "DataNascimento",
                table: "Usuarios");

            migrationBuilder.DropColumn(
                name: "Genero",
                table: "Usuarios");

            migrationBuilder.DropColumn(
                name: "TipoTelefone",
                table: "Usuarios");

            migrationBuilder.DropColumn(
                name: "Pais",
                table: "Enderecos");

            migrationBuilder.DropColumn(
                name: "TipoLogradouro",
                table: "Enderecos");

            migrationBuilder.DropColumn(
                name: "TipoResidencia",
                table: "Enderecos");

            migrationBuilder.DropColumn(
                name: "NomeImpresso",
                table: "Cartoes");
        }
    }
}
