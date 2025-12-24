import Help from "../../models/Help";

const FindContextualService = async (pageKey: string): Promise<Help | null> => {
  const help = await Help.findOne({
    where: {
      helpType: "contextual",
      pageKey: pageKey
    },
    order: [["createdAt", "DESC"]]
  });

  return help;
};

export default FindContextualService;


