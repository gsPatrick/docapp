const crypto = require('crypto');
const { Op } = require('sequelize');

// Algoritmo e chave para criptografia
const ALGORITHM = 'aes-256-cbc';
const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_KEY || 'your-32-char-secret-key-here-123456', 'utf8').slice(0, 32);
const IV_LENGTH = 16;

// Função para criptografar texto
function encrypt(text) {
  if (!text) return null;

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);

  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  return iv.toString('hex') + ':' + encrypted;
}

// Função para descriptografar texto
function decrypt(encryptedText) {
  if (!encryptedText) return null;

  const textParts = encryptedText.split(':');
  const iv = Buffer.from(textParts.shift(), 'hex');
  const encryptedData = textParts.join(':');

  const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);

  let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

// Função para obter a chave OpenAI descriptografada (uso interno apenas)
// Suporta excludeIds para fallback quando uma chave falha (401/429)
async function getDecryptedOpenAIKey(db, tokenId = null, excludeIds = []) {
  try {
    let token;

    if (tokenId) {
      token = await db.OpenAIToken.findByPk(tokenId);
    } else {
      const whereClause = { isActive: true };
      if (excludeIds.length > 0) {
        whereClause.id = { [Op.notIn]: excludeIds };
      }

      token = await db.OpenAIToken.findOne({
        where: whereClause,
        order: [['updatedAt', 'DESC'], ['createdAt', 'DESC']]
      });
    }

    if (!token || !token.key) {
      console.log('⚠️ Nenhum token ativo no banco. Configure um token no painel admin.');
      return null;
    }

    return decrypt(token.key);
  } catch (error) {
    console.error('Erro ao descriptografar chave OpenAI:', error);
    return null;
  }
}

// Função que retorna tanto a chave quanto o ID do token (para retry logic)
async function getDecryptedOpenAIKeyWithId(db, tokenId = null, excludeIds = []) {
  try {
    let token;

    if (tokenId && !excludeIds.includes(tokenId)) {
      token = await db.OpenAIToken.findByPk(tokenId);
    } else {
      const whereClause = { isActive: true };
      if (excludeIds.length > 0) {
        whereClause.id = { [Op.notIn]: excludeIds };
      }

      token = await db.OpenAIToken.findOne({
        where: whereClause,
        order: [['updatedAt', 'DESC'], ['createdAt', 'DESC']]
      });
    }

    if (!token || !token.key) {
      console.log('⚠️ Nenhum token ativo no banco. Configure um token no painel admin.');
      return { apiKey: null, tokenId: null };
    }

    return {
      apiKey: decrypt(token.key),
      tokenId: token.id
    };
  } catch (error) {
    console.error('Erro ao descriptografar chave OpenAI:', error);
    return { apiKey: null, tokenId: null };
  }
}

module.exports = {
  encrypt,
  decrypt,
  getDecryptedOpenAIKey,
  getDecryptedOpenAIKeyWithId
};