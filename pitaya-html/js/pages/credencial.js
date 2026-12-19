// One printable credential: credencial.html?id=...
function drawQrCode(text) {
  if (!window.qrcode) return ""; // Without the library the identifier is still shown.
  const code = window.qrcode(0, "M");
  code.addData(text);
  code.make();
  const svg = code
    .createSvgTag({ cellSize: 4, margin: 4, scalable: true })
    .replace('fill="white"', 'fill="#FFF7F9"')
    .replace('fill="black"', 'fill="#6B1F45"');
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup(ctx, data) {
    const { t, local } = Pitaya;
    const credential = data.credentials.find((item) => item.id === Pitaya.param("id"));
    if (!credential) return () => ({ found: false });

    const competency = PitayaData.getCompetency(credential.competencyId);
    const verificationUrl = Pitaya.url("verificar.html", {
      codigo: credential.credentialIdentifier,
    });
    const qrCode = drawQrCode(new URL(verificationUrl, location.href).href);

    return () => ({
      found: true,
      competency: competency && local(competency.name),
      score: credential.score,
      issuedAt: Pitaya.date(credential.issuedAt),
      curriculumVersion: competency && competency.curriculumVersion,
      status:
        credential.verificationStatus === "valid"
          ? t("Válida", "Valid")
          : credential.verificationStatus,
      qrCode,
      identifier: credential.credentialIdentifier,
      verificationUrl,
      print: () => window.print(),
    });
  },
});
