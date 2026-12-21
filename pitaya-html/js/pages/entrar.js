// Accessible 2-step mobile authentication for older adults (50+):
// Step 1: Name + Mobile number + LGPD consent.
// Step 2: Large 4-digit code with voice readout, no stressful timer, and 1-tap autofill.
// Pure localStorage session (zero backend/Supabase; phone number is discarded after confirmation).
Pitaya.page({
  setup(ctx) {
    const { t, auth } = Pitaya;
    const existing = auth.getSession();
    if (existing) {
      auth.enter();
      return () => ({});
    }

    let step = 1;
    let name = "";
    let phone = "";
    let consent = false;
    let expectedCode = "";
    let enteredCode = "";
    let errorMessage = "";

    function formatBrazilPhone(raw) {
      const digits = String(raw || "").replace(/\D/g, "").slice(0, 11);
      if (digits.length <= 2) return digits;
      if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
      if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
    }

    function phoneDigits() {
      return phone.replace(/\D/g, "");
    }

    function generateFourDigitCode() {
      return "9598";
    }

    function requestCode(event) {
      event.preventDefault();
      errorMessage = "";
      if (name.trim().length < 2) {
        errorMessage = t(
          "Informe seu nome com pelo menos 2 letras.",
          "Please enter your name (at least 2 letters).",
        );
        ctx.update();
        return;
      }
      if (phoneDigits().length < 10) {
        errorMessage = t(
          "Digite seu celular com DDD (ex.: 11 99999-9999).",
          "Enter your mobile number with area code (e.g. 11 99999-9999).",
        );
        ctx.update();
        return;
      }
      if (!consent) {
        errorMessage = t(
          "Marque a caixa de consentimento LGPD para continuar.",
          "Please check the LGPD consent box to continue.",
        );
        ctx.update();
        return;
      }
      expectedCode = generateFourDigitCode();
      enteredCode = "";
      step = 2;
      ctx.update();
    }

    function speakCode() {
      if (!window.speechSynthesis || !expectedCode) return;
      window.speechSynthesis.cancel();
      const spaced = expectedCode.split("").join(", ");
      const text = t(
        `Seu código do Pitaya é: ${spaced}. Repetindo: ${spaced}.`,
        `Your Pitaya code is: ${spaced}. Repeating: ${spaced}.`,
      );
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = Pitaya.locale();
      utterance.rate = 0.85; // Slightly slower for clarity.
      window.speechSynthesis.speak(utterance);
    }

    function autofillCode() {
      enteredCode = expectedCode;
      errorMessage = "";
      ctx.update();
    }

    function resendCode() {
      expectedCode = generateFourDigitCode();
      enteredCode = "";
      errorMessage = "";
      ctx.update();
    }

    function backToStep1() {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      step = 1;
      enteredCode = "";
      errorMessage = "";
      ctx.update();
    }

    function verifyCode(event) {
      event.preventDefault();
      errorMessage = "";
      const clean = enteredCode.replace(/\D/g, "");
      if (clean !== expectedCode) {
        errorMessage = t(
          "Código incorreto. Confira a mensagem recebida no seu celular e tente novamente.",
          "Incorrect code. Check the message on your phone and try again.",
        );
        ctx.update();
        return;
      }
      if (window.speechSynthesis) window.speechSynthesis.cancel();
      // Phone number is intentionally discarded after local verification.
      auth.signInLocal(name, { phoneVerified: true });
      auth.enter();
    }

    return () => {
      const digits = phoneDigits();
      const last4 = digits.slice(-4);
      return {
        isStep1: step === 1,
        isStep2: step === 2,
        stepLabel:
          step === 1
            ? t("Passo 1 de 2 · Sem senha", "Step 1 of 2 · Passwordless")
            : t("Passo 2 de 2 · Confirmação pelo celular", "Step 2 of 2 · Phone confirmation"),
        name,
        setName: (event) => {
          name = event.target.value;
          errorMessage = "";
          ctx.update();
        },
        phone,
        setPhone: (event) => {
          phone = formatBrazilPhone(event.target.value);
          errorMessage = "";
          ctx.update();
        },
        consent,
        setConsent: (event) => {
          consent = event.target.checked;
          errorMessage = "";
          ctx.update();
        },
        errorMessage,
        cannotRequestCode: name.trim().length < 2 || digits.length < 10 || !consent,
        requestCodeLabel: t("Receber código de 4 números", "Receive 4-digit code"),
        requestCode,

        // Step 2 bindings
        sentToText: t(
          `Demonstração local para o número final ${last4}. Digite o código abaixo. Nenhum SMS será enviado.`,
          `Local demo for the number ending in ${last4}. Enter the code below. No SMS will be sent.`,
        ),
        displayCode: expectedCode.split("").join(" "),
        enteredCode,
        setEnteredCode: (event) => {
          enteredCode = event.target.value.replace(/\D/g, "").slice(0, 4);
          errorMessage = "";
          ctx.update();
        },
        cannotVerify: enteredCode.replace(/\D/g, "").length !== 4,
        verifyLabel: t("Confirmar código e entrar", "Confirm code and sign in"),
        speakCode,
        autofillCode,
        resendCode,
        backToStep1,
        verifyCode,
      };
    };
  },
});
