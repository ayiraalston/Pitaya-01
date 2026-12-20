// The job agent with the learner's own goal and quiz results.
Pitaya.page({
  account: true,
  load: () => Pitaya.api("getBootstrap"),
  setup(ctx, data) {
    const path = data.learningPath;
    if (!path) return () => ({ needsPlan: true });
    let toLearn = data.questionnaire.toLearn || [];
    const agent = Pitaya.jobAgent(ctx, {
      area: path.pathwayType,
      experience: data.questionnaire.q4 || [],
      have: data.competencies
        .filter((item) => ["demonstrated", "credential_earned"].includes(item.status))
        .map((item) => item.competencyId),
      name: data.profile.preferredName,
      toLearn: () => toLearn,
      setSkillToLearn: async (skillId, wanted) => {
        ({ toLearn } = await Pitaya.api("setSkillToLearn", { skillId, wanted }));
      },
    });
    return () => ({ needsPlan: false, agent: agent() });
  },
});
