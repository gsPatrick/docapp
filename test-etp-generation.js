/**
 * Script de Teste: Verificação da estrutura de geração de ETP
 * Verifica: DFD.docx, prompts, templates e funções implementadas
 */

const path = require('path');
const fs = require('fs');
const mammoth = require('mammoth');

// Função auxiliar para extrair campos via regex
function extrairCampo(texto, regex) {
    const match = texto.match(regex);
    return match ? match[1].trim() : null;
}

async function testarGeracaoETP() {
    console.log('🚀 Iniciando teste de geração de ETP...\n');

    try {
        // 1. Carregar e extrair texto do DFD.docx
        const dfdPath = path.join(__dirname, 'documentos', 'DFD.docx');
        console.log('📄 Carregando DFD de:', dfdPath);

        if (!fs.existsSync(dfdPath)) {
            throw new Error('Arquivo DFD.docx não encontrado');
        }

        const docxBuffer = fs.readFileSync(dfdPath);
        const result = await mammoth.extractRawText({ buffer: docxBuffer });
        const textoDFD = result.value;

        console.log('✅ Texto extraído do DFD:');
        console.log('   - Total de caracteres:', textoDFD.length);
        console.log('   - Primeiros 800 caracteres:');
        console.log('   ' + textoDFD.substring(0, 800).replace(/\n/g, '\n   '));
        console.log('\n');

        // 2. Simular resumo do DFD (parsing básico)
        const resumoDFD = {
            numero_dfd: extrairCampo(textoDFD, /DFD\s*(?:N[ºo°]?\.?|número)?\s*[:.]?\s*(\d+[\d\/-]*(\/\d+)?)/i) || 'TESTE-001',
            numero_sgd: extrairCampo(textoDFD, /SGD\s*(?:N[ºo°]?\.?)?\s*[:.]?\s*([\d\/-]+)/i) || '12345/2025',
            tipo_objeto: textoDFD.toLowerCase().includes('serviço') ? 'Serviço' : 'Bem',
            valor_estimado: extrairCampo(textoDFD, /(R\$\s*[\d\.,]+)/i) || 'R$ 10.000,00'
        };

        console.log('📊 Resumo do DFD extraído:');
        console.log(JSON.stringify(resumoDFD, null, 2));
        console.log('\n');

        // 3. Verificar prompts atualizados
        const promptsPath = path.join(__dirname, 'documentos', 'prompts-verbatim-blocos.txt');
        if (fs.existsSync(promptsPath)) {
            const promptsContent = fs.readFileSync(promptsPath, 'utf8');
            console.log('🤖 Arquivo de prompts encontrado:');
            console.log('   - Tamanho:', promptsContent.length, 'caracteres');

            const temBloco3 = promptsContent.includes('FÓRMULA OBRIGATÓRIA') || promptsContent.includes('memória de cálculo');
            const temBloco4 = promptsContent.includes('justificativa_tecnica') || promptsContent.includes('JUSTIFICATIVA TÉCNICA');
            const temBloco7 = promptsContent.includes('posicionamento_conclusivo');

            console.log('\n   📋 Verificação de prompts:');
            console.log('   - Bloco 3 (cálculos):', temBloco3 ? '✅ OK' : '⚠️ Verificar');
            console.log('   - Bloco 4 (justificativas):', temBloco4 ? '✅ OK' : '⚠️ Verificar');
            console.log('   - Bloco 7 (conclusivo):', temBloco7 ? '✅ OK' : '⚠️ Verificar');
            console.log('\n');
        }

        // 4. Verificar template ETP.docx
        const templatePath = path.join(__dirname, 'documentos', 'ETP.docx');
        if (fs.existsSync(templatePath)) {
            const stats = fs.statSync(templatePath);
            console.log('📜 Template ETP.docx encontrado:');
            console.log('   - Tamanho:', (stats.size / 1024).toFixed(2), 'KB');
        }

        // 5. Verificar consolidar-etp-final.js
        const consolidarPath = path.join(__dirname, 'pages', 'api', 'documentos', 'consolidar-etp-final.js');
        if (fs.existsSync(consolidarPath)) {
            const consolidarContent = fs.readFileSync(consolidarPath, 'utf8');
            const temMapBlocos = consolidarContent.includes('function mapBlocosToTemplate');

            console.log('\n🔧 Arquivo consolidar-etp-final.js:');
            console.log('   - Função mapBlocosToTemplate:', temMapBlocos ? '✅ Implementada' : '❌ Não encontrada');
        }

        // 6. Verificar page.js corrigido
        const pagePath = path.join(__dirname, 'app', 'documentos', 'etp', 'page.js');
        if (fs.existsSync(pagePath)) {
            const pageContent = fs.readFileSync(pagePath, 'utf8');
            const linhas = pageContent.split('\n').length;
            const temAtualizarValor = pageContent.includes('atualizarValorPergunta');
            const temDependenciasObj = pageContent.includes('dependencias') && pageContent.includes('valor') && pageContent.includes('texto');
            const temVisualizarBloco = pageContent.includes('visualizarBloco');
            const temNavegarBloco = pageContent.includes('navegarBloco');
            const temConsolidarETP = pageContent.includes('consolidarETP');
            const temFazerDownload = pageContent.includes('fazerDownload');

            console.log('\n📝 Arquivo page.js (ETP):');
            console.log('   - Total de linhas:', linhas);
            console.log('   - Função atualizarValorPergunta:', temAtualizarValor ? '✅ OK' : '❌ Faltando');
            console.log('   - Suporte a dependências {valor, texto}:', temDependenciasObj ? '✅ OK' : '❌ Faltando');
            console.log('   - Função visualizarBloco:', temVisualizarBloco ? '✅ OK' : '❌ Faltando');
            console.log('   - Função navegarBloco:', temNavegarBloco ? '✅ OK' : '❌ Faltando');
            console.log('   - Função consolidarETP:', temConsolidarETP ? '✅ OK' : '❌ Faltando');
            console.log('   - Função fazerDownload:', temFazerDownload ? '✅ OK' : '❌ Faltando');
        }

        console.log('\n' + '='.repeat(60));
        console.log('✅ TESTE DE ESTRUTURA CONCLUÍDO!');
        console.log('='.repeat(60));
        console.log('\n📌 Para testar a geração completa com IA:');
        console.log('   1. Inicie o servidor: npm run dev');
        console.log('   2. Acesse: http://localhost:3000/documentos/etp');
        console.log('   3. Faça upload do arquivo documentos/DFD.docx');
        console.log('   4. Gere os 7 blocos e consolide o ETP');

    } catch (error) {
        console.error('\n❌ ERRO:', error.message);
        console.error(error.stack);
    }
}

testarGeracaoETP();
