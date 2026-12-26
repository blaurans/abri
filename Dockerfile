FROM nginx:alpine

COPY index.html manifest.webmanifest sw.js /usr/share/nginx/html/
COPY css js assets features /usr/share/nginx/html/

EXPOSE 80
