import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { ResponseGateway } from "../responseGateway";
import { addressRequest } from "./validator";
import { usecase } from "./usecase.factory";
import { AccuracyStatusEnum } from "@src/domain/enums/accuracy-status.enum";
import { ZodError } from "zod";

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    const { address } = addressRequest.parse(JSON.parse(event.body));

    const result = await usecase.execute(address);

    if (!result) {
      return ResponseGateway.badRequest({ status: AccuracyStatusEnum.UNVERIFIABLE }).build();
    }

    return ResponseGateway.ok(result).build();
  } catch (error) {
    if (error instanceof ZodError) {
      return ResponseGateway.badRequest(error.errors).build();
    }
    // validar erros do zod
    return ResponseGateway.internalServerError({ status: AccuracyStatusEnum.UNVERIFIABLE }).build();
  }
};
