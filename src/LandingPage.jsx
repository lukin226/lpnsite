import "./LandingPage.css";
import logoPng from "./assets/lpn-logo.png";

export default function LandingPage({
  token,
  user,
  onOpenAuth,
  onOpenDashboard,
  onLogout,
}) {
  const isAuthed = Boolean(token);
  const displayName = user?.name || "Account";

  function scrollToId(id) {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <div className="landing-page">
      <div className="landing-glow"></div>

      <header className="landing-header">
        <div className="landing-container landing-header-inner">
          <button className="landing-brand-button" onClick={() => scrollToId("top")} type="button">
            <div className="landing-brand">
              <img src={logoPng} alt="LPN logo" className="landing-brand-logo" />
              <div>
                <div className="landing-brand-title">LPN</div>
                <div className="landing-brand-subtitle">Private Network</div>
              </div>
            </div>
          </button>

          <nav className="landing-nav">
            <button type="button" onClick={() => scrollToId("features")}>Features</button>
            <button type="button" onClick={() => scrollToId("how")}>How it works</button>
            <button type="button" onClick={() => scrollToId("plans")}>Plans</button>
            <button type="button" onClick={() => scrollToId("faq")}>FAQ</button>
          </nav>

          <div className="landing-header-actions">
            {isAuthed ? (
              <>
                <button className="landing-secondary-btn" type="button" onClick={onOpenDashboard}>
                  {displayName}
                </button>
                <button className="landing-ghost-btn" type="button" onClick={onLogout}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  className="landing-ghost-btn"
                  type="button"
                  onClick={() => onOpenAuth("login")}
                >
                  Login
                </button>
                <button
                  className="landing-secondary-btn"
                  type="button"
                  onClick={() => onOpenAuth("register")}
                >
                  Get access
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="top">
        <section className="hero-section">
          <div className="landing-container hero-grid">
            <div className="hero-copy">
              <div className="section-pill">Private network • Premium access</div>

              <h1 className="hero-title">
                LPN — private network,
                <br />
                redefined.
              </h1>

              <p className="hero-text">
                Премиальный приватный доступ без лишнего шума. Быстрое подключение,
                аккуратная логика и чистый интерфейс в одном пространстве.
              </p>

              <div className="hero-actions">
                <button
                  className="landing-primary-btn"
                  type="button"
                  onClick={() => (isAuthed ? onOpenDashboard() : onOpenAuth("register"))}
                >
                  {isAuthed ? "Open dashboard" : "Get access"}
                </button>

                <button
                  className="landing-secondary-btn"
                  type="button"
                  onClick={() => scrollToId("plans")}
                >
                  View plans
                </button>
              </div>

              <div className="hero-line">
                Fast setup • Clean interface • Device control
              </div>

              <div className="mini-cards">
                <div className="mini-card">
                  <div className="mini-card-title">Easy setup</div>
                  <div className="mini-card-text">Запуск за считанные минуты</div>
                </div>
                <div className="mini-card">
                  <div className="mini-card-title">Secure access</div>
                  <div className="mini-card-text">Чистый и закрытый доступ</div>
                </div>
                <div className="mini-card">
                  <div className="mini-card-title">2 devices</div>
                  <div className="mini-card-text">На одну подписку</div>
                </div>
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-visual-card">
                <div className="hero-visual-top">
                  <span>LPN identity</span>
                  <span>Live preview</span>
                </div>
                <div className="hero-visual-body">
                  <div className="hero-logo-blend">
                    <img src={logoPng} alt="LPN visual" className="hero-logo-image" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="content-section" id="features">
          <div className="landing-container">
            <div className="section-top">
              <div>
                <div className="section-pill">Why LPN</div>
                <h2 className="section-title">
                  Built for clean access,
                  <br />
                  speed and control.
                </h2>
              </div>
              <p className="section-text">
                LPN сочетает премиальный минимализм и практичную инфраструктуру:
                быстрое подключение, управление устройствами и аккуратный интерфейс.
              </p>
            </div>

            <div className="feature-grid">
              <div className="feature-card feature-card-large">
                <div className="feature-badge">01</div>
                <h3>Fast setup</h3>
                <p>Подключение без сложных действий и лишней рутины.</p>
              </div>
              <div className="feature-card">
                <div className="feature-badge">02</div>
                <h3>Private access</h3>
                <p>Закрытый доступ с акцентом на спокойный и чистый UX.</p>
              </div>
              <div className="feature-card">
                <div className="feature-badge">03</div>
                <h3>Device control</h3>
                <p>Удобное управление устройствами внутри подписки.</p>
              </div>
              <div className="feature-card feature-card-wide">
                <div className="feature-badge">04</div>
                <h3>Premium experience</h3>
                <p>Тёмная premium-подача и только нужные действия без мусора.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="content-section" id="how">
          <div className="landing-container">
            <div className="section-top">
              <div>
                <div className="section-pill">How it works</div>
                <h2 className="section-title">
                  Three steps.
                  <br />
                  One clean flow.
                </h2>
              </div>
              <p className="section-text">
                Пользователь сначала видит сайт, потом входит в аккаунт,
                а дальше — либо экран оплаты, либо панель управления.
              </p>
            </div>

            <div className="how-grid">
              <div className="how-card">
                <div className="feature-badge">01</div>
                <h3>Create account</h3>
                <p>Регистрация или логин через кнопки на главном экране.</p>
              </div>
              <div className="how-card">
                <div className="feature-badge">02</div>
                <h3>Activate access</h3>
                <p>Если подписки нет, открывается экран оплаты, а не кабинет.</p>
              </div>
              <div className="how-card">
                <div className="feature-badge">03</div>
                <h3>Manage devices</h3>
                <p>После активации пользователь попадает в dashboard.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="content-section" id="plans">
          <div className="landing-container">
            <div className="section-top">
              <div>
                <div className="section-pill">Pricing</div>
                <h2 className="section-title">
                  One simple plan.
                  <br />
                  Clean access.
                </h2>
              </div>
              <p className="section-text">
                Один понятный premium-план, который даёт быстрый вход в сервис.
              </p>
            </div>

            <div className="pricing-layout">
              <div className="pricing-card">
                <div className="pricing-chip">Most popular</div>
                <div className="pricing-name">LPN Access</div>

                <div className="pricing-row">
                  <div className="pricing-price">150₽</div>
                  <div className="pricing-period">/ 30 days</div>
                </div>

                <p className="pricing-description">
                  Базовый premium-доступ к LPN с удобным управлением устройствами.
                </p>

                <div className="pricing-list">
                  <div className="pricing-item">Private network access</div>
                  <div className="pricing-item">Up to 2 devices</div>
                  <div className="pricing-item">Fast device creation</div>
                  <div className="pricing-item">Minimal setup flow</div>
                </div>

                <div className="pricing-actions">
                  <button
                    className="landing-primary-btn"
                    type="button"
                    onClick={() => (isAuthed ? onOpenDashboard() : onOpenAuth("register"))}
                  >
                    {isAuthed ? "Open dashboard" : "Get access"}
                  </button>
                  <button
                    className="landing-secondary-btn"
                    type="button"
                    onClick={() => scrollToId("faq")}
                  >
                    View details
                  </button>
                </div>
              </div>

              <div className="pricing-note">
                <div className="section-pill small-pill">Why this format</div>
                <h3>Less noise. Better conversion.</h3>
                <p>
                  Вместо перегруженной сетки тарифов пользователь видит один
                  понятный оффер. Это делает страницу чище и сильнее.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="content-section" id="faq">
          <div className="landing-container">
            <div className="section-top">
              <div>
                <div className="section-pill">FAQ</div>
                <h2 className="section-title">
                  Questions,
                  <br />
                  answered simply.
                </h2>
              </div>
              <p className="section-text">Короткие и понятные ответы без перегруза.</p>
            </div>

            <div className="faq-grid">
              <div className="faq-card">
                <h3>How many devices can I connect?</h3>
                <p>Одна подписка позволяет подключить до двух устройств.</p>
              </div>
              <div className="faq-card">
                <h3>What happens if I am not logged in?</h3>
                <p>Кнопки доступа переводят на экран логина или регистрации.</p>
              </div>
              <div className="faq-card">
                <h3>What happens if I have no subscription?</h3>
                <p>После входа ты увидишь экран оплаты, а не пустой кабинет.</p>
              </div>
              <div className="faq-card">
                <h3>Can I open my account from the landing page?</h3>
                <p>Да. Если ты уже вошёл, кнопка в хедере откроет dashboard.</p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
