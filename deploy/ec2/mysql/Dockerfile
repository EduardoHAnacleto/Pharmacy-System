# MySQL with low-memory.cnf baked in, rather than bind-mounted.
#
# MySQL ignores an option file that anyone can write to - silently, but for one
# warning in its own log. A bind mount from a Windows checkout always shows as
# 0777 inside the container, so the local cloud simulation ran on stock settings
# (Performance Schema on, a 128 MB pool, 151 connections) while claiming to
# mirror production, and a deploy copied over from Windows would have done the
# same on the EC2. Copied in with fixed permissions, the file applies wherever
# the image is built.
#
# Built by `docker compose up` on first run; after editing the .cnf, rebuild
# with `docker compose up -d --build db`.
FROM mysql:8.0

COPY --chmod=0644 low-memory.cnf /etc/mysql/conf.d/low-memory.cnf
