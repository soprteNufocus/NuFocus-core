/**
 * @NApiVersion 2.1
 * @NModuleScope Public
 */

define([
  'N/error',
  'N/log',
  'N/runtime',
  'N/url',
  'N/ui/serverWidget',
  'N/ui/message',
  'N/redirect'
],

  function (
    error,
    log,
    runtime,
    url,
    serverWidget,
    message,
    redirect
  ) {

    var widgetInformation = {
      dao: null,
      form: null,
      title: '',
      isFormCreated: function () {
        if (!this.form)
          executeException('widgetInformation.form', "The form was not created or loaded");
        return true;
      },
      isDaoLoaded: function () {
        if (!this.dao)
          executeException('widgetInformation.form', "The dao Context was not loaded");
        return true;
      },
      getName: function (id) {
        return this.dao.get(id) ? this.dao.get(id) : "-  Undefined -";
      }
    };

    function executeException(name, message, notify) {
      throw error.create({
        name: name,
        message: message,
        notifyOff: notify === true ? true : false
      });
    }

    function init(inputDao) {
      widgetInformation.dao = inputDao;
    }

    function createForm(key, type) {
      return factoryForm({
        key: key,
        type: type
      })
    }

    function adapterForm(form, type) {
      return factoryForm({
        form: form,
        type: type,
      })
    }

    function adapterField(field, inputData) {

      let label = field.getLabel();

      let context = {
        id: 'custpage_' + field.context.id,
        sublist: field.context.sublist,
        container: field.context.container,
        type: inputData.type,
        source: inputData.source,
      };

      let fieldWrapper = new prototypeField(context);

      fieldWrapper.setLabel(label);

      return fieldWrapper;
    }

    function factoryForm(input) {
      let formRequest = null;
      let type = input.type;
      let key = input.key;
      let form = input.form;
      if (!widgetInformation.isDaoLoaded())
        executeException("factoryForm.error", "The DAO context is not defined.");
      if (!type)
        executeException("factoryForm.error", "The type form context is not defined.");

      switch (type) {
        case "basic":
          formRequest = new basicForm(form, key);
          break;
        default:
          executeException('factoryForm.error', "the type will be : basic, list or assitant")
      }

      return formRequest;

    }

    class prototypeButton {

      constructor(inputData) {
        let context = {
          id: inputData.id,
          type: inputData.type ? inputData.type : 'normal',
          function: inputData.function,
          sublist: inputData.sublist,
          primitive: null,
          display: 'normal',
        };

        if (inputData.load) {
          context.primitive = widgetInformation.form.getButton(context.id);

          if (context.primitive.isDisabled) {
            context.display = 'disabled';
          } else {
            if (context.primitive.isHidden)
              context.display = 'hidden';
          }

        } else {
          if (context.sublist) {
            let sublist = widgetInformation.form.getSublist(context.sublist);
            context.primitive = sublist.addButtom({
              id: context.id,
              label: widgetInformation.getName(context.id),
              functionName: context.function
            })
          } else {
            switch (context.type) {
              case "submit": {
                context.primitive = widgetInformation.form.addSubmitButton(
                  widgetInformation.getName(context.id)
                );
                break;
              }
              case "reset": {
                context.primitive = widgetInformation.form.addResetButton(
                  widgetInformation.getName(context.id)
                );
                break;
              }
              default: {
                context.primitive = widgetInformation.form.addButton({
                  id: context.id,
                  label: widgetInformation.getName(context.id),
                  functionName: context.function
                })
              }
            }
          }
        }

        this.context = context;

      }

      setLabel(label) {
        context.primitive.label = label;
      }

      getLabel() {
        return context.primitive.label
      }

      setDisplay(type) {

        switch (type) {
          case 'hidden': {
            this.context.primitive.isHidden = true;
            this.context.display = 'hidden';
            break;
          }
          case 'disabled': {
            this.context.primitive.isDisabled = true;
            this.context.display = 'disabled';
            break;
          }
          default: {
            this.context.primitive.isHidden = false;
            this.context.primitive.isDisabled = false;
            this.context.display = 'normal';
            break;
          }

        }

        return this;
      }

      getDisplay() {
        return this.context.display;
      }

    }

    class prototypeField {

      constructor(inputData) {

        let form = widgetInformation.form;

        let fieldContext = {
          id: inputData.id,
          label: widgetInformation.getName(inputData.id),
          type: inputData.type,
          container: inputData.container,
          sublist: inputData.sublist,
          source: inputData.source
        }

        if (!inputData.load) {

          if (fieldContext.sublist) {
            form.getSublist(fieldContext.sublist).addField(fieldContext);
          } else {
            form.addField(fieldContext);
          }
        } else {
          let primitiveField = this.getPrimitiveField();
          fieldContext.type = primitiveField.type;
        }

        this.context = fieldContext;
        this.mandatory = false;
        this.display = 'normal';
        this.layout = '';
      }

      getPrimitiveField() {
        let form = widgetInformation.form;
        let basicField = null;
        if (this.context.sublist) {
          basicField = form.getSublist(this.context.sublist).getField(this.context.id);
        } else {
          basicField = form.getField(this.context.id);
        }
        return basicField;
      }

      insertBefore(inputID) {
        let basicField = this.getPrimitiveField();
        widgetInformation.form.insertField({
          field: basicField,
          nextfield: inputID
        });
      }

      getID() {
        return this.context.id;
      }

      setLabel(label) {
        this.getPrimitiveField().label = label;
      }

      getLabel() {
        return this.getPrimitiveField().label;
      }

      setSize(input) {

        let basicField = this.getPrimitiveField();

        if (this.context.type == 'richtext') {
          if (input.height)
            basicField.richTextHeight = input.height;
          if (input.width)
            basicField.richTextWidth = input.width;
        } else {
          basicField.updateDisplaySize(input);
        }
        return this;
      }

      getSize() {
        let size = {
          height: '',
          width: ''
        };
        let basicField = this.getPrimitiveField();
        if (this.context.type == 'richtext') {
          size.height = basicField.richTextHeight;
          size.width = basicField.richTextHeight;
        } else {
          size.height = basicField.height;
          size.width = basicField.width;
        }
        return size;
      }

      setMandatory(mandatory) {
        let basicField = this.getPrimitiveField();
        basicField.isMandatory = mandatory ? true : false;
        this.mandatory = mandatory;
        return this;
      }

      setDisplay(display) {
        let basicField = this.getPrimitiveField();
        if (display) {
          switch (display) {
            case "edit":
              basicField.updateDisplayType({
                displayType: serverWidget.FieldDisplayType.ENTRY
              });
              break;
            case "onlyRead":
              basicField.updateDisplayType({
                displayType: serverWidget.FieldDisplayType.INLINE
              });
              break;
            case "hidden":
              basicField.updateDisplayType({
                displayType: serverWidget.FieldDisplayType.HIDDEN
              });
              break;
            case "disabled":
              basicField.updateDisplayType({
                displayType: serverWidget.FieldDisplayType.DISABLED
              });
              break;
            case "normal":
              basicField.updateDisplayType({
                displayType: serverWidget.FieldDisplayType.NORMAL
              });
              break;
          }
        }
        this.display = display;
        return this;
      }

      setLayout(layoutType) {
        let basicField = this.getPrimitiveField();
        if (layoutType) {
          switch (layoutType) {
            case "newColumn": {
              basicField.updateBreakType({
                breakType: serverWidget.FieldBreakType.STARTCOL
              });
            }
              break;
            case "newRow": {
              basicField.updateLayoutType({
                layoutType: serverWidget.FieldLayoutType.OUTSIDE
              });

              basicField.updateBreakType({
                breakType: serverWidget.FieldBreakType.STARTROW
              });
            }
              break;
            case "outsideBelow": {
              basicField.updateLayoutType({
                layoutType: serverWidget.FieldLayoutType.OUTSIDEBELOW
              });

              basicField.updateBreakType({
                breakType: serverWidget.FieldBreakType.STARTROW
              });
            }
              break;
            case "firstRow": {
              basicField.updateLayoutType({
                layoutType: serverWidget.FieldLayoutType.OUTSIDEABOVE
              });
              basicField.updateDisplaySize({
                height: 30,
                width: 270
              });
            }
              break;
          }
        }
        this.layout = layoutType;
        return this;
      }

      setPropperties(input) {

        if (input.mandatory)
          this.setMandatory(input.mandatory);

        if (input.display)
          this.setDisplay(input.display);

        if (input.layout)
          this.setLayout(input.layout);

        return this;
      }

      getValue() {
        return this.getPrimitiveField().defaultValue;
      }

      setValue(value) {

        let formatValue = value;

        if (this.context.type == 'checkbox') {

          if (formatValue === true) {
            formatValue = 'T';
          }
          if (formatValue === false) {
            formatValue = 'F';
          }
        }

        this.getPrimitiveField().defaultValue = formatValue;
      }

      setOptions(input) {

        let basicField = this.getPrimitiveField();
        if (!input.removeFirstLine)
          basicField.addSelectOption({
            value: "",
            text: ""
          });

        if (Array.isArray(input.lines)) {

          for (var i = 0; i < input.lines.length; i++) {
            basicField.addSelectOption({
              value: input.lines[i].id,
              text: input.lines[i].text
            });
          }
        } else {
          log.error(this.context.id + " field error", "The input lines is not an array.")
        }
        return this;
      }
    }

    class prototypeGroup {

      constructor(inputData) {
        this.context = {
          id: inputData.id,
          tab: inputData.tab,
          primitive: null,
        }
        this.primitive = widgetInformation.form.addFieldGroup({
          id: inputData.id,
          label: widgetInformation.getName(inputData.id),
          tab: inputData.tab
        })
      }

      addField(id, type, source) {
        let inputData = {
          id: id,
          type: type,
          source: source,
          container: this.context.id
        };
        return new prototypeField(inputData);
      }
    }

    class prototypeTable {

      constructor(inputData) {

        let form = widgetInformation.form;

        let inputContext = {
          id: inputData.id,
          tab: inputData.tab,
          type: inputData.type,
          primitive: null,
          columns: [],
          rows: 0
        };

        inputContext.primitive = form.getSublist(inputContext.id);

        if (!inputContext.primitive) {
          inputContext.primitive = form.addSublist({
            id: inputContext.id,
            label: widgetInformation.getName(inputContext.id),
            type: inputContext.type,
            tab: inputContext.tab
          });
        }
        this.context = inputContext;
      }

      addColumn(id, type, source) {

        this.context.columns.push(id);

        let inputData = {
          id: id,
          type: type,
          source: source,
          sublist: this.context.id
        }
        return new prototypeField(inputData);
      }

      addRow(inputArray) {

        if (!Array.isArray(inputArray))
          executeException('primitiveTable.error', "The Row must be an Array.");

        let columnsNumber = (inputArray.length < this.context.columns.length) ?
          inputArray.length : this.context.columns.length;

        let primitiveSubList = this.context.primitive;

        for (var i = 0; i < columnsNumber; i++) {
          if (inputArray[i]) {
            primitiveSubList.setSublistValue({
              id: this.context.columns[i],
              line: this.context.rows,
              value: inputArray[i]
            });
          }
        }
        this.context.rows++;
      }

      addButton(id, functionName) {

        let input = {
          id: id,
          function: functionName
        };
        return new prototypeButton(input);

      }
      generateRefreshButton() {
        this.context.primitive.addRefreshButton();
      }

      generateMarkAllButtons() {
        this.context.primitive.addMarkAllButtons();
      }
    }

    class prototypeTab {

      constructor(inputTab) {

        let context = {
          id: inputTab.id,
          parent: inputTab.parent,
          load: inputTab.load,
          next: inputTab.next,
          primitive: null
        }

        let form = widgetInformation.form;

        if (context.load) {

          context.primitive = context.parent ? form.getTab(context.id) : form.getSubtab(context.id)

        } else {

          if (context.parent) {
            context.primitive = form.addSubtab({
              id: context.id,
              label: widgetInformation.getName(context.id),
              tab: context.parent
            })
          } else {
            context.primitive = form.addTab({
              id: context.id,
              label: widgetInformation.getName(context.id),
            });
          }

        }
        this.context = context;
      }

      addTab(id) {

        return new prototypeTab({
          id: id,
          parent: this.context.id
        });
      }

      addField(id, type, source) {

        let inputData = {
          id: id,
          type: type,
          source: source,
          container: this.context.id
        }

        return new prototypeField(inputData);
      }

      addTable(id, type) {

        let inputData = {
          id: id,
          type: type,
          tab: this.context.id
        }
        return new prototypeTable(inputData);
      }

      addGroup(id) {

        let inputData = {
          id: id,
          tab: this.context.id
        }

        return new prototypeGroup(inputData)
      }
    }

    class prototypeForm {

      constructor(form, key) {
        if (typeof form != 'object')
          executeException('prototypeForm.error', "The input form is not object.");

        widgetInformation.title = form.title;

        widgetInformation.form = form;

      }

      setTitle(title) {
        if (widgetInformation.isFormCreated()) {
          widgetInformation.form.title = title;
          widgetInformation.title = title;
        }
      }

      getTitle() {
        if (widgetInformation.isFormCreated())
          return widgetInformation.title;
      }

      printPage() {
        if (widgetInformation.isFormCreated())
          return widgetInformation.form;
      }
    }

    class basicForm extends prototypeForm {

      constructor(form, idTitle) {

        var currentForm = form;
        if (!currentForm)
          currentForm = serverWidget.createForm(widgetInformation.getName(idTitle));

        super(currentForm, idTitle);

        this.isJSImported = false;

      }

      addTab(id) {
        return new prototypeTab({
          id: id,
        });
      }

      getTab(id) {
        return new prototypeTab({
          id: id,
          load: true
        })
      }

      addField(id, type, source) {
        let inputData = {
          id: id,
          type: type,
          source: source,
        }
        return new prototypeField(inputData);
      }

      getField(id) {

        let inputData = {
          id: id,
          load: true
        }
        return new prototypeField(inputData)
      }

      addTable(id, type) {

        let inputData = {
          id: id,
          type: type,
        }
        return new prototypeTable(inputData);
      }

      addGroup(id) {
        let inputData = {
          id: id,
        }
        return new prototypeGroup(inputData)
      }

      createRecordLink(id, name, type) {
        let href = url.resolveRecord({
          recordType: type,
          recordId: id,
          isEditMode: false,
        });

        return '<a class="dottedlink"' + ' href="' +
          href + '" target="_blank">' + (name ? name : '- None - ') + '</a>';
      }

      addSubmitButton(id) {
        let input = {
          id: id,
          type: 'submit'
        }
        return new prototypeButton(input);
      }

      addResetButton(id) {
        let input = {
          id: id,
          type: 'reset'
        }
        return new prototypeButton(input);
      }

      addButton(id, functionName) {
        let input = {
          id: id,
          type: 'normal',
          function: functionName
        }
        return new prototypeButton(input);
      }

      getButton(id) {
        let input = {
          id: id,
          load: true
        }
        return new prototypeButton(input);
      }

      showMessage(type, content, duration) {

        widgetInformation.form.addPageInitMessage({
          title: widgetInformation.title,
          message: content,
          type: message.Type[type.toUpperCase()],
          duration: duration
        })

      }
    }

    function reloadPage() {
      redirect.toSuitelet({
        scriptId: runtime.getCurrentScript().id,
        deploymentId: runtime.getCurrentScript().deploymentId,
      })
    }

    return {
      init: init,
      createForm: createForm,
      adapterForm: adapterForm,
      adapterField: adapterField,
      reloadPage: reloadPage,
    }

  });
