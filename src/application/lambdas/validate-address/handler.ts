import { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from "aws-lambda";
import { ResponseGateway } from "../responseGateway";
import { addressRequest } from "./validator";
import { usecase } from "./usecase.factory";

export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  try {
    const { address } = addressRequest.parse(JSON.parse(event.body));

    const result = await usecase.execute(address);

    if (!result) {
      return ResponseGateway.badRequest({ message: "Address not found", status: "unverifiable" }).build();
    }

    return ResponseGateway.ok(result).build();
  } catch (error) {
    console.error(error);
    return ResponseGateway.internalServerError(error).build();
  }
};
