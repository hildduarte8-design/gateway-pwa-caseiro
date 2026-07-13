# 1. Copie para a raiz do projeto (supondo que o arquivo esteja em outra pasta)
cp audit-hardcodes.sh /home/hildduarte/Documentos/Projetos/gateway-pwa-caseiro-main-0.5/

# 2. Dê permissão
chmod +x /home/hildduarte/Documentos/Projetos/gateway-pwa-caseiro-main-0.5/audit-hardcodes.sh

# 3. Execute
cd /home/hildduarte/Documentos/Projetos/gateway-pwa-caseiro-main-0.5/
./audit-hardcodes.sh

# 4. Veja o resultado
cat audit-report.txt