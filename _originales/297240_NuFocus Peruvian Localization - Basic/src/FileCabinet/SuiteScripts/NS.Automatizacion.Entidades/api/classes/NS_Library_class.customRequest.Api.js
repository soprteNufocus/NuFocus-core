/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define(['N'],

  function (N) {

    /* Standard Modules */
    var https = N.https;
    var http = N.http;
    var error = N.error;

    function createHttpRequest(endPoint, data, inputMethod, bearer) {

      var maxLimit = 5;
      var petition = 1;
      var isAccept = true;
      var response = null;
      var method = inputMethod ? inputMethod : 'POST';

      var headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      };

      if (bearer) {
        headers['Authorization'] = 'Bearer ' + bearer;
      }

      do {
        try {
          response = https.request({
            method: method,
            url: endPoint,
            headers: headers,
            body: JSON.stringify(data)
          });
          response = response.body;
          response = JSON.parse(response);

        } catch (err) {
          response = null;
        }
        petition++;
      } while (!isAccept && petition < maxLimit)

      if (!response) {
        throw error.create({
          name: 'SERVER_CONECTION_FAILED',
          message: 'Tried to connect to the server but it does not respond.'
        });
      }

      return response;

    }


    function CustomRequest(endPoint) {
      this.endPoint = endPoint;
      this.authorization = null;
      this.method = null;
    }

    CustomRequest.prototype.setMethod = function (method) {
      this.method = method;
    }


    CustomRequest.prototype.setAuthorization = function (token) {
      this.authorization = token;
    }

    CustomRequest.prototype.send = function (path, data) {
      return createHttpRequest(this.endPoint + "" + path, data, this.method, this.authorization);
    }

    return {
      create: function (endPoint) {
        return new CustomRequest(endPoint)
      }
    }

  });
