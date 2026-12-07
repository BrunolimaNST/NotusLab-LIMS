-- CreateEnum
CREATE TYPE "SetorFuncionario" AS ENUM ('RECEPCAO', 'LABORATORIO', 'ADMIN');

-- CreateEnum
CREATE TYPE "CategoriaProfissional" AS ENUM ('BIOMEDICO', 'BIOLOGO', 'FARMACEUTICO', 'TEC_ENFERMAGEM', 'MEDICO');

-- CreateTable
CREATE TABLE "laboratorios" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "laboratorios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "funcionarios" (
    "id" TEXT NOT NULL,
    "laboratorioId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT,
    "cargo" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "setor" "SetorFuncionario" NOT NULL,
    "categoriasPermitidas" "CategoriaProfissional"[],
    "registroConselho" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "funcionarios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "laboratorios_slug_key" ON "laboratorios"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "funcionarios_laboratorioId_username_key" ON "funcionarios"("laboratorioId", "username");

-- AddForeignKey
ALTER TABLE "funcionarios" ADD CONSTRAINT "funcionarios_laboratorioId_fkey" FOREIGN KEY ("laboratorioId") REFERENCES "laboratorios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
