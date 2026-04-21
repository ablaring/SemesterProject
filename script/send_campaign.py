import os
import sys
import time
import smtplib
import ssl
from email.message import EmailMessage
from email.utils import formataddr, make_msgid
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

SMTP_HOST = os.environ.get('SMTP_HOST', '')
SMTP_PORT = int(os.environ.get('SMTP_PORT', '587'))
SMTP_USER = os.environ.get('SMTP_USER', '')
SMTP_PASS = os.environ.get('SMTP_PASS', '')

FROM_EMAIL = os.environ.get('FROM_EMAIL', '')
FROM_NAME = os.environ.get('FROM_NAME', 'EchoNav')
REPLY_TO = os.environ.get('REPLY_TO', FROM_EMAIL)

THROTTLE_SEC = float(os.environ.get('THROTTLE_SEC', '1.0'))


def load_emails(filepath):
    emails = []
    with open(filepath, encoding='utf-8') as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith('#'):
                emails.append(line)
    return emails


def build_message(to_email, subject, html_body, text_body):
    msg = EmailMessage()
    msg['Subject'] = subject
    msg['From'] = formataddr((FROM_NAME, FROM_EMAIL))
    msg['To'] = to_email
    msg['Reply-To'] = REPLY_TO
    msg['Message-ID'] = make_msgid(domain=FROM_EMAIL.split('@')[-1])

    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype='html')
    return msg


def main():
    if len(sys.argv) != 5:
        print('Usage: python send.py emails.txt "Sujet" template.html template.txt')
        raise SystemExit(2)

    emails_path, subject, html_path, text_path = sys.argv[1:]

    html_body = Path(html_path).read_text(encoding='utf-8')
    text_body = Path(text_path).read_text(encoding='utf-8')
    subscribers = load_emails(emails_path)

    if not subscribers:
        print('Aucun email dans la liste.')
        return

    print(f'Campagne : "{subject}" -> {len(subscribers)} destinataire(s)\n')

    context = ssl.create_default_context()
    sent = errors = 0

    with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=30) as server:
        server.ehlo()
        server.starttls(context=context)
        server.ehlo()
        server.login(SMTP_USER, SMTP_PASS)

        for email in subscribers:
            try:
                msg = build_message(email, subject, html_body, text_body)
                server.send_message(msg)
                sent += 1
                print(f'  OK [{sent}] {email}')
            except Exception as e:
                errors += 1
                print(f'  ERREUR {email} : {e}')
            time.sleep(THROTTLE_SEC)

    print(f'\nTermine. {sent} envoye(s), {errors} erreur(s).')


if __name__ == '__main__':
    main()