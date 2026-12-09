# PRISMAL - GUÍA OFICIAL DE DESPLIEGUE

Este documento describe el procedimiento estándar para actualizar:

-   Backend Admin
-   Backend Multi-Tenant
-   Frontend Admin
-   Frontend Tenant
-   Nginx

Servidor: /var/www/projects/prismal

  -------------------
  1\) BACKEND ADMIN
  -------------------

Servicio: prismal-admin.service

Código fuente: /var/www/projects/prismal/backend-admin

Binario utilizado por el servicio: /usr/local/bin/prismar

PASOS DE ACTUALIZACIÓN:

1.  cd /var/www/projects/prismal/backend-admin
2.  git pull origin main
3.  go build -o prismar ./cmd
4.  mv -f prismar /usr/local/bin/prismar
5.  systemctl restart prismal-admin
6.  systemctl status prismal-admin
7.  journalctl -u prismal-admin -n 50 --no-pager

  --------------------------
  2\) BACKEND MULTI-TENANT
  --------------------------

Servicio: prismar-backend-multi.service

Código fuente: /var/www/projects/prismal/backend-multi

PASOS:

1.  cd /var/www/projects/prismal/backend-multi
2.  git pull origin main
3.  go build -o backend-multi ./cmd
4.  mv -f backend-multi /usr/local/bin/backend-multi
5.  systemctl restart prismar-backend-multi
6.  systemctl status prismar-backend-multi
7.  journalctl -u prismar-backend-multi -n 50 --no-pager

  --------------------
  3\) FRONTEND ADMIN
  --------------------

Ruta servidor: /var/www/projects/prismal/frontend-admin

PASOS:

1.  npm run build
2.  Subir contenido de dist al servidor
3.  chown -R www-data:www-data /var/www/projects/prismal/frontend-admin
4.  nginx -t
5.  systemctl reload nginx

  ---------------------
  4\) FRONTEND TENANT
  ---------------------

Ruta servidor: /var/www/projects/prismal/frontend-tenant

PASOS:

1.  npm run build
2.  Subir contenido de dist
3.  chown -R www-data:www-data /var/www/projects/prismal/frontend-tenant
4.  nginx -t
5.  systemctl reload nginx

  -----------
  5\) NGINX
  -----------

Configuraciones: /etc/nginx/sites-available/ /etc/nginx/sites-enabled/

Validar: nginx -t

Recargar: systemctl reload nginx

Reiniciar completo: systemctl restart nginx

Logs: tail -n 50 /var/log/nginx/error.log

FIN DEL DOCUMENTO

nano /etc/nginx/sites-enabled/tenants.prismar.org
nano /etc/nginx/sites-enabled/prismar.org
sudo nginx -t && sudo systemctl reload nginx

scp -r dist/* root@187.77.205.68:/var/www/projects/prismal/frontend-tenant
scp -r dist/* root@187.77.205.68:/var/www/projects/prismal/frontend