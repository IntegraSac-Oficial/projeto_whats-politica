import TeamTask from "../../models/TeamTask";

interface Request {
  companyId: number | string;
  userId: number | string;
}

interface Response {
  count: number;
}

const GetOverdueCountService = async ({
  companyId,
  userId
}: Request): Promise<Response> => {
  const count = await TeamTask.count({
    where: {
      companyId,
      userId,
      status: "atrasada"
    }
  });

  return { count };
};

export default GetOverdueCountService;
