import { useState } from 'react';
import type { FormEvent } from 'react';
import { Modal, Button, Input, IconButton, Icon, Tabs } from '../ui';
import { useLogin, useRegister } from '../../api/auth';
import styles from './AuthModal.module.css';

type Mode = 'login' | 'register';
type LoginMethod = 'email' | 'phone';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  initialMode?: Mode;
}

export function AuthModal({ open, onClose, initialMode = 'login' }: AuthModalProps) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('email');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const login = useLogin();
  const register = useRegister();

  const isPending = login.isPending || register.isPending;
  const error = (login.error as Error)?.message ?? (register.error as Error)?.message;

  const reset = () => {
    setIdentifier('');
    setPassword('');
    setName('');
    login.reset();
    register.reset();
  };

  const switchMode = (m: Mode) => { reset(); setMode(m); };
  const handleClose = () => { reset(); onClose(); };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (mode === 'login') {
        await login.mutateAsync({ email: identifier, password });
      } else {
        await register.mutateAsync({ email: identifier, password, name: name || undefined });
      }
      handleClose();
    } catch {
      // shown via error state
    }
  };

  return (
    <Modal open={open} onClose={handleClose} width={440}>
      <div className={styles.modalHeader}>
        <h2 className={styles.heading}>
          {mode === 'login' ? 'Вход' : 'Регистрация'}
        </h2>
        <IconButton onClick={handleClose} label="закрыть"><Icon.X /></IconButton>
      </div>

      {mode === 'login' && (
        <div className={styles.methodToggle}>
          <Tabs
            value={loginMethod}
            onChange={(v) => { setLoginMethod(v as LoginMethod); setIdentifier(''); }}
            options={[
              { value: 'email', label: 'Email' },
              { value: 'phone', label: 'Телефон' },
            ]}
          />
        </div>
      )}

      <form onSubmit={handleSubmit} className={styles.form}>
        {mode === 'register' && (
          <Input
            label="Имя"
            placeholder="Как вас зовут?"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        )}

        {mode === 'login' && loginMethod === 'phone' ? (
          <Input
            label="Телефон"
            type="tel"
            placeholder="+7 999 000 00 00"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            autoComplete="tel"
          />
        ) : (
          <Input
            label="Email"
            type="email"
            placeholder="example@mail.ru"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            autoComplete="email"
          />
        )}

        <Input
          label="Пароль"
          type="password"
          placeholder={mode === 'register' ? 'Минимум 6 символов' : '••••••••'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          error={error}
        />

        <Button type="submit" full size="lg" disabled={isPending} className={styles.submitBtn}>
          {isPending ? '...' : mode === 'login' ? 'Войти' : 'Создать аккаунт'}
        </Button>
      </form>

      <div className={styles.switchRow}>
        {mode === 'login' ? (
          <>Нет аккаунта?{' '}
            <button type="button" onClick={() => switchMode('register')} className={styles.switchBtn}>
              Зарегистрироваться
            </button>
          </>
        ) : (
          <>Уже есть аккаунт?{' '}
            <button type="button" onClick={() => switchMode('login')} className={styles.switchBtn}>
              Войти
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}
