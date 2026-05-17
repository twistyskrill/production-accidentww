import styles from './StaticPage.module.css';

export function ContactsPage() {
  return (
    <section className={styles.page}>
      <div className="container">
        <h1 className={styles.title}>Остались какие-то вопросы?</h1>
        <div className={styles.body} style={{ fontSize: 20, fontWeight: 500 }}>
          <p>
            Возникли какие-либо проблемы с совершением нового заказа или же существующим? В таком случае Вам
            необходимо обратиться к нашей технической поддержке, которая постарается оперативно урегулировать все
            возникшие проблемы как можно скорее.
          </p>
          <p>На выбор предоставляются сразу 3 возможных варианта отправки обращения нашей технической поддержке.</p>
          <p style={{ color: '#909090', marginBottom: 32 }}>
            Среднее время ожидания ответа от технической поддержки может варьироваться от 5 минут до 12 часов.
          </p>
          <div style={{ display: 'flex', gap: 0, flexWrap: 'wrap' }}>
            <a
              href="https://t.me/accidentworldwide"
              target="_blank"
              rel="noopener noreferrer"
              style={contactBtnOutline}
            >
              Telegram
            </a>
            <a
              href="https://vk.com/accidentworldwide"
              target="_blank"
              rel="noopener noreferrer"
              style={contactBtnOutline}
            >
              ВКонтакте
            </a>
            <a href="mailto:accidentworldwide@gmail.com" style={contactBtnFill}>
              accidentworldwide@gmail.com
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

const contactBtnOutline: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 250,
  height: 44,
  fontSize: 16,
  fontWeight: 600,
  color: '#000',
  background: '#fff',
  border: '1px solid #000',
  textDecoration: 'none',
};

const contactBtnFill: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 44,
  padding: '0 24px',
  fontSize: 16,
  fontWeight: 600,
  color: '#fff',
  background: '#000',
  border: '1px solid #000',
  textDecoration: 'none',
};
